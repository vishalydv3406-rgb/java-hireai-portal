CREATE FUNCTION portal_activity() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  candidate_user uuid;
  recruiter_user uuid;
  role_title text;
BEGIN
  SELECT c.user_id, r.user_id, j.title INTO candidate_user, recruiter_user, role_title
    FROM candidate_profiles c, jobs j JOIN recruiter_profiles r ON r.id=j.recruiter_id
    WHERE c.id=NEW.candidate_id AND j.id=NEW.job_id;
  IF TG_OP='INSERT' OR OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO application_events(application_id,old_status,new_status,comment)
      VALUES (NEW.id,OLD.status,NEW.status,NEW.notes);
  END IF;
  IF TG_OP='INSERT' OR NEW.status IS DISTINCT FROM OLD.status OR NEW.notes IS DISTINCT FROM OLD.notes THEN
    INSERT INTO notifications(user_id,type,title,body,entity_id,entity_type)
      VALUES (CASE WHEN NEW.status IN ('APPLIED','WITHDRAWN') THEN recruiter_user ELSE candidate_user END,
        'APPLICATION',role_title,NEW.status,NEW.id,'APPLICATION');
  END IF;
  IF NEW.status <> 'INTERVIEW_SCHEDULED' THEN
    UPDATE interviews SET status=CASE WHEN NEW.status='OFFERED' THEN 'COMPLETED' ELSE 'CANCELLED' END
      WHERE application_id=NEW.id AND status='SCHEDULED';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER portal_activity AFTER INSERT OR UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION portal_activity();
