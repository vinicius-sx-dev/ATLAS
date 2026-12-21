CREATE VIEW objective_prompt_exposure AS
 SELECT g.user_id,i.family,i.prompt
 FROM diagnostic_response r JOIN diagnostic_item i ON i.id=r.item_id
 JOIN diagnostic_session d ON d.id=r.session_id JOIN student_goal g ON g.id=d.goal_id
 UNION ALL
 SELECT g.user_id,i.family,i.prompt
 FROM learning_assessment_item r JOIN diagnostic_item i ON i.id=r.item_id
 JOIN learning_assessment a ON a.id=r.assessment_id JOIN student_goal g ON g.id=a.goal_id
 UNION ALL
 SELECT a.user_id,i.family,i.prompt
 FROM exam_attempt_item i JOIN exam_attempt a ON a.id=i.attempt_id
 UNION ALL
 SELECT r.user_id,r.family,i.prompt
 FROM written_exam_objective_response r JOIN diagnostic_item i ON i.id=r.item_id;
