# Real notebook photography — test only

Two authentic, independently photographed math notebooks from Wikimedia Commons.
Both derivative JPEG fixtures are licensed CC BY-SA 3.0:
https://creativecommons.org/licenses/by-sa/3.0/. They are not Atlas exercises or
student submissions and are never loaded by production seeds.

- `notebook-legible.jpg`: SucreRouge, [Mathnote894462.jpg](https://commons.wikimedia.org/wiki/File:Mathnote894462.jpg).
  EXIF orientation corrected; cropped to the visible partial derivative at the
  origin, rotated, resized, JPEG recompressed and metadata removed.
- `notebook-occluded.jpg`: Smorgasbord, [Math answers with a pen and calculator.jpg](https://commons.wikimedia.org/wiki/File:Math_answers_with_a_pen_and_calculator.jpg).
  Orientation corrected, resized, JPEG recompressed and metadata removed.
  A pen hides some of the equations; the visible answer d approximates 10.

The local HTTP harness returns a manually specified transcription of the
visible region, keyed by the image's SHA-256, with explicit uncertainty for
the occluded image. This is a transport, privacy and confirmation test, NOT
measurement of an OCR model's recognition quality or a representative
sampling of all learner handwriting. Attribution and share-alike apply to the
photographic derivatives, not the surrounding software.
