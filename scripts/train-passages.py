"""Rebuild the on-device sentence classifier with Python and scikit-learn."""
import json
from pathlib import Path
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report

# Synthetic snippets only. The final five entries per topic form the test split.
samples = {
'benefits': [
 'Employee benefits and perks','Health insurance for the family','Comprehensive medical dental and vision coverage',
 'Flexible paid time off','Paid vacation and holidays','We provide parental leave','Annual learning stipend',
 'Wellness and gym allowance','Free lunch at our office','Retirement plan and pension contributions',
 'We offer health and life insurance','Unlimited vacation days','Generous benefits package','Family medical cover',
 'Paid sick leave','Home office stipend','Travel allowance and relocation assistance','Our benefits include flexible hours',
 'Health care and dental insurance','Paid maternity and paternity leave',
 'We cover vision and dental expenses','Employees receive paid parental leave','Benefits include a gym membership',
 'Enjoy unlimited vacation','Family health insurance included'],
'requirements': [
 'Minimum qualifications','Required technical skills','What you bring','Prior experience with Java is required',
 'At least three years of industry experience','Bachelor degree in computer science','Strong knowledge of SQL',
 'Proficiency in Python and Git','Must have excellent communication skills','Experience developing scalable systems',
 'Preferred qualifications','Familiarity with cloud platforms','We require a valid work permit','Degree or equivalent experience',
 'Hands on experience with data pipelines','Requirements for the position','You should be proficient in English',
 'Demonstrated ability to lead projects','Working knowledge of React','Must be comfortable with distributed systems',
 'Strong communication and SQL skills','A degree in engineering is required','Five years of experience with APIs',
 'Proficiency in Java','Minimum knowledge of Linux'],
'responsibilities': [
 'Responsibilities and duties','Your day to day tasks','What you will do','You will design and build reliable APIs',
 'Write and maintain tests','Lead cross functional initiatives','Collaborate with product teams','Develop new features',
 'Mentor junior engineers','Own the development lifecycle','Support customers and resolve issues',
 'Manage and improve our infrastructure','Analyze data and build dashboards','Partner with sales and marketing',
 'Deliver software to production','You will work with stakeholders','Build and deploy services','Implement performance improvements',
 'Design scalable applications','Drive product strategy and execution',
 'You will build data pipelines','Develop and maintain APIs','Mentor new team members','Collaborate with designers',
 'Own and improve the platform'],
'compensation': [
 'Base salary range','Annual compensation package','This position pays per hour','Pay range for this role',
 'Competitive salary and equity','Performance bonus','Salary depends on location','Total cash compensation',
 'Incentives and stock options','Base pay varies by region','Annual salary in USD','Monthly stipend for interns',
 'Compensation and equity','The target bonus is ten percent','Hourly wage','Salary starting at',
 'Stock grants and commissions','The expected pay band','Annual base remuneration','The estimated salary is',
 'The base salary varies by experience','Annual bonus included','Compensation depends on region',
 'Equity and stock options','Hourly pay for engineers'],
'description': [
 'About our company','About the team','We are a software company','Our mission is to help people',
 'We are hiring a product designer','The role is based in India','Remote work is possible','Hybrid office in Bengaluru',
 'We welcome all applicants','Equal opportunity employer','Please submit an application','Contact the recruiter',
 'We are building a better future','Our team is growing','This is a remote position','Our values and culture',
 'Join our team of engineers','We are looking for a Java engineer','This office is in London','We respect your privacy',
 'Meet our company','This role is based in Singapore','Our team is hiring','Please apply online','We are an equal opportunity employer']
}
def split(test):
    return list(zip(*[(line,label) for label,rows in samples.items()
                      for line in (rows[-5:] if test else rows[:-5])]))

train, y = split(False)
test, expected = split(True)
vectorizer = CountVectorizer(binary=True,token_pattern=r'[a-z]{3,}')
classifier = LogisticRegression(C=4, max_iter=500).fit(vectorizer.fit_transform(train), y)
print(classification_report(expected,classifier.predict(vectorizer.transform(test)),zero_division=0))
data = dict(labels=classifier.classes_.tolist(), bias=classifier.intercept_.round(5).tolist(),
            weights=dict(zip(vectorizer.get_feature_names_out().tolist(),classifier.coef_.T.round(5).tolist())))
path = Path(__file__).resolve().parents[1]/'frontend/src/passage-model.mjs'
path.write_text('// Generated by scripts/train-passages.py\nexport default '+json.dumps(data,separators=(',',':'))+'\n')
