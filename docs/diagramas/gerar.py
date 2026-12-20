"""Diagramas matemáticos autorais: SVG determinístico, sem dependências externas."""
from pathlib import Path
from html import escape
from math import sin,cos,pi,exp,sqrt
import hashlib
import json

ROOT=Path(__file__).parent
W,H=800,480
X0,X1,Y0,Y1=100,740,80,400
COLORS=['#075985','#b45309','#047857']
def line(x,y,a,b,color='#cbd5e1',width=1,dash=''):
    return f'<line x1="{x:.2f}" y1="{y:.2f}" x2="{a:.2f}" y2="{b:.2f}" stroke="{color}" stroke-width="{width}"'+(f' stroke-dasharray="{dash}"' if dash else '')+'/>'
def text(x,y,s,anchor='start',size=16,weight='normal',color='#1e293b'):
    return f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="DejaVu Sans, sans-serif" font-size="{size}" font-weight="{weight}" fill="{color}">{escape(s)}</text>'
def curve(f,a,b,n=160):
    return [(a+(b-a)*i/n,f(a+(b-a)*i/n)) for i in range(n+1)]
def plot(slug,title,desc,xlabel,ylabel,xlim,ylim,xticks,yticks,series):
    sx=lambda x:X0+(x-xlim[0])/(xlim[1]-xlim[0])*(X1-X0)
    sy=lambda y:Y1-(y-ylim[0])/(ylim[1]-ylim[0])*(Y1-Y0)
    el=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title" aria-describedby="desc">',f'<title id="title">{escape(title)}</title>',f'<desc id="desc">{escape(desc)}</desc>','<rect width="800" height="480" fill="#fff"/>',text(40,38,title,size=22,weight='bold'),text(40,61,ylabel,size=15)]
    for x in xticks:
        el.extend([line(sx(x),Y0,sx(x),Y1),text(round(sx(x),2),424,f'{x:g}',anchor='middle')])
    for y in yticks:
        el.extend([line(X0,sy(y),X1,sy(y)),text(89,round(sy(y)+5,2),f'{y:g}',anchor='end')])
    el.extend([line(X0,Y1,X1,Y1,'#334155',2),line(X0,Y0,X0,Y1,'#334155',2),text(740,448,xlabel,anchor='end',size=15)])
    if xlim[0]<0<xlim[1]: el.append(line(sx(0),Y0,sx(0),Y1,'#64748b',1.5))
    if ylim[0]<0<ylim[1]: el.append(line(X0,sy(0),X1,sy(0),'#64748b',1.5))
    el.append('<defs><clipPath id="graph"><rect x="100" y="80" width="640" height="320"/></clipPath></defs>')
    for i,(label,points) in enumerate(series):
        color=COLORS[i]
        pts=' '.join(f'{sx(x):.2f},{sy(y):.2f}' for x,y in points)
        el.append(f'<polyline clip-path="url(#graph)" points="{pts}" stroke="{color}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none"/>')
        if slug=="progressao":
            for x,y in points:
                el.append(f'<circle cx="{sx(x):.2f}" cy="{sy(y):.2f}" r="4.5" fill="{color}" stroke="#fff" stroke-width="1"/>')
        lx=105+i*215
        el.extend([line(lx,465,lx+24,465,color,3),text(lx+30,470,label,size=13,color=color)])
    el.append('</svg>')
    data='\n'.join(el)+'\n'
    (ROOT/(slug+'.svg')).write_text(data,encoding='utf-8')
    return {'file':slug+'.svg','title':title,'description':desc,'sha256':hashlib.sha256(data.encode()).hexdigest()}

plots=[]
def add(*args): plots.append(plot(*args))
add('proporcao-inversa','Relação inversa: xy = 12','Curva de y=12/x para x positivo.','x','y',(1,12),(0,12),[1,3,6,9,12],[0,3,6,9,12],[('y = 12/x',curve(lambda x:12/x,1,12))])
add('parabola-raizes','Parábola: raízes e vértice','y=(x−1)(x−3), raízes 1 e 3, vértice (2,−1).','x','y',(0,4),(-2,4),[0,1,2,3,4],[-2,-1,0,1,2,3,4],[('y = (x−1)(x−3)',curve(lambda x:(x-1)*(x-3),0,4))])
add('seno-cosseno','Seno e cosseno','Funções em um período, ângulo expresso em múltiplos de π.','θ / π','Valor',(0,2),(-1.2,1.2),[0,.5,1,1.5,2],[-1,-.5,0,.5,1],[('sen θ',curve(lambda t:sin(pi*t),0,2)),('cos θ',curve(lambda t:cos(pi*t),0,2))])
add('exponencial-log','Funções inversas: exponencial e logaritmo','Gráficos de 2^x e log₂(x), simétricos por reflexão na reta y=x.','x','y',(-3,5),(-3,5),[-3,-2,-1,0,1,2,3,4,5],[-3,-2,-1,0,1,2,3,4,5],[('2ˣ',curve(lambda x:2**x,-3,2.4)),('log₂ x',[(2**t,t) for t in [-3+i*5.3/160 for i in range(161)]]),('y = x',[(-3,-3),(5,5)])])
add('sistema-linear','Sistema linear: interseção','As retas y=2x−1 e y=5−x intersectam em (2,3).','x','y',(0,4),(-1,7),[0,1,2,3,4],[-1,1,3,5,7],[('y = 2x−1',[(0,-1),(4,7)]),('y = 5−x',[(0,5),(4,1)])])
add('progressao','Progressões: aritmética e geométrica','Sequências n=0 a 5; segmentos conectam pontos apenas para guia visual.','n','Termo',(0,5),(0,35),list(range(6)),[0,5,10,15,20,25,30,35],[('2 + 3n',[(n,2+3*n) for n in range(6)]),('2ⁿ',[(n,2**n) for n in range(6)])])
add('movimento-acelerado','Movimento com aceleração constante','v=2+3t m/s. A área sob a curva em 4 s é 32 m.','tempo (s)','velocidade (m/s)',(0,4),(0,14),[0,1,2,3,4],[0,2,5,8,11,14],[('v = 2 + 3t',[(0,2),(4,14)])])
add('posicao-acelerada','Posição em movimento acelerado','x=2t+1,5t² m; inclinação da curva é a velocidade instantânea.','tempo (s)','posição (m)',(0,4),(0,32),[0,1,2,3,4],[0,8,16,24,32],[('x = 2t + 1,5t²',curve(lambda t:2*t+1.5*t*t,0,4))])
add('impulso','Impulso: área sob a força','Pulso trapezoidal: 0 a 12 N em 1 s, patamar por 2 s, retorno a zero em 1 s. Área total 36 N·s.','tempo (s)','força (N)',(0,4),(0,12),[0,1,2,3,4],[0,3,6,9,12],[('F(t)',[(0,0),(1,12),(3,12),(4,0)])])
add('atrito','Atrito estático e cinético','N=100 N, μs=0,4, μk=0,25. Após limiar de 40 N, módulo cinético 25 N.','força aplicada (N)','módulo do atrito (N)',(0,70),(0,50),[0,10,20,30,40,50,60,70],[0,10,20,25,30,40,50],[('estático',[(0,0),(40,40)]),('cinético',[(40,25),(70,25)])])
add('energia-mecanica','Queda livre ideal: energia','m=1 kg, g=10 m/s², lançamento do repouso a 10 m. E total=100 J.','altura (m)','energia (J)',(0,10),(0,100),[0,2,4,6,8,10],[0,20,40,60,80,100],[('potencial',[(0,0),(10,100)]),('cinética',[(0,100),(10,0)]),('total',[(0,100),(10,100)])])
add('oscilacao','Oscilação harmônica simples','x=0,2 cos(2πt) m: amplitude 0,2 m e período 1 s.','tempo (s)','posição (m)',(0,2),(-.25,.25),[0,.5,1,1.5,2],[-.2,-.1,0,.1,.2],[('x(t)',curve(lambda t:.2*cos(2*pi*t),0,2))])
add('pressao','Pressão hidrostática manométrica','Água: ρ=1000 kg/m³, g=10 m/s². Pressão manométrica 10h kPa.','profundidade (m)','pressão (kPa)',(0,5),(0,50),[0,1,2,3,4,5],[0,10,20,30,40,50],[('p = ρgh',[(0,0),(5,50)])])
add('resistores','Dois resistores ôhmicos','Retas V=2I e V=5I. Inclinação V/I é resistência em ohms.','corrente (A)','tensão (V)',(0,4),(0,20),[0,1,2,3,4],[0,5,10,15,20],[('R = 2 Ω',[(0,0),(4,8)]),('R = 5 Ω',[(0,0),(4,20)])])
add('carga-capacitor','Carga de capacitor RC','q/Qfinal=1−exp(−t/RC). Em t=RC, fração ≈0,632.','t / RC','q / Qfinal',(0,5),(0,1),[0,1,2,3,4,5],[0,.2,.4,.6,.8,1],[('carga normalizada',curve(lambda t:1-exp(-t),0,5))])
add('gas-isotermico','Gás ideal: transformação isotérmica','pV=12 L·bar numa quantidade fixa de gás à temperatura constante.','volume (L)','pressão (bar)',(1,12),(0,12),[1,3,6,9,12],[0,3,6,9,12],[('p = 12/V',curve(lambda x:12/x,1,12))])
add('titulacao-acido-forte','Titulação: ácido e base fortes','25 mL HCl 0,1 M, NaOH 0,1 M, 25 °C. Modelo ideal; equivalência em 25 mL.','volume de NaOH (mL)','pH',(0,50),(0,14),[0,10,20,25,30,40,50],[0,2,4,7,10,12,14],[('pH ideal',curve(lambda v:7 if abs(v-25)<1e-10 else (-__import__('math').log10((2.5-.1*v)/(25+v)) if v<25 else 14+__import__('math').log10((.1*v-2.5)/(25+v))),0,50,400))])
add('cinetica-primeira-ordem','Cinética de primeira ordem','Concentração relativa C/C₀=exp(−kt); meia-vida para kt=ln 2.','kt','C / C₀',(0,4),(0,1),[0,1,2,3,4],[0,.25,.5,.75,1],[('C/C₀',curve(lambda t:exp(-t),0,4))])

(ROOT/'manifesto.json').write_text(json.dumps(plots,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
