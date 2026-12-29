-- Fictional practice listings, never eligible for applications
INSERT INTO companies (id,name,slug,industry)
SELECT ('20000000-0000-0000-0000-0000000000'||n)::uuid,company,lower(company),industry
FROM (VALUES (21,'Pixelbay','Design'),(22,'Northbeam','Data'),(23,'Skygrid','Cloud'),(24,'Riverly','Mobile')) c(n,company,industry);

INSERT INTO jobs (id,company_id,recruiter_id,title,description,requirements,location,remote_type,employment_type,min_experience_years,salary_min,salary_max,salary_currency,status,published_at)
SELECT ('50000000-0000-0000-0000-0000000000'||n)::uuid,
('20000000-0000-0000-0000-0000000000'||n)::uuid,'30000000-0000-0000-0000-000000000001',
title,description,skills,city,mode,kind,years,salary,salary*1.5,'INR','PUBLISHED',now()-(n-21)*interval '1 day'
FROM (VALUES
(21,'Product Designer','Design mobile onboarding flows, prototype interactions and run usability tests with new users.','Figma, HTML and CSS','Bengaluru','HYBRID','FULL_TIME',2,1200000),
(22,'Machine Learning Engineer','Train and evaluate recommendation models for an online marketplace. Track drift and improve retrieval quality.','Python, PyTorch and SQL','Remote','REMOTE','FULL_TIME',1,1500000),
(23,'Cloud Engineering Intern','Automate deployments and build observability dashboards alongside a platform engineer.','AWS, Docker and Linux','Chennai','ONSITE','INTERNSHIP',0,360000),
(24,'Android Developer','Build an offline-first expense tracker with background sync. Test connectivity changes and slow devices.','Kotlin, Git and REST API','Pune','REMOTE','CONTRACT',2,1000000)
) t(n,title,description,skills,city,mode,kind,years,salary);
