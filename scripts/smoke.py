"""Exercise a local disposable portal with fictional data. Requires Python 3.10+."""
import json
import secrets
import datetime as dt
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = "http://127.0.0.1:8080/api/v1/"


def call(path, token=None, body=None, method="GET", expected_error=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = json.dumps(body).encode() if body is not None else None
    request = Request(ROOT + path, data, headers, method=method)
    try:
        with urlopen(request, timeout=30) as response:
            raw = response.read()
    except HTTPError as error:
        if expected_error and error.code == expected_error:
            return
        raise
    assert expected_error is None, f"{path} unexpectedly succeeded"
    return json.loads(raw) if raw else None


def signup(role):
    email = secrets.token_hex(8) + "@example.invalid"
    password = secrets.token_hex(20) + "Aa7!"
    creds = dict(email=email, password=password)
    data = call("auth/register", None, dict(**creds, role=role, fullName="Portal Tester"), "POST")
    assert data["user"]["role"] == role
    call("auth/login", None, dict(email=email, password="incorrect"), "POST", 401)
    auth = call("auth/login", None, creds, "POST")
    return auth["accessToken"]


def test_portal():
    recruiter = signup("RECRUITER")
    candidate = signup("CANDIDATE")
    call("recruiter/jobs", candidate, expected_error=403)
    call("companies", recruiter, {"name": "Local Test " + secrets.token_hex(4)}, "POST")
    job = call("recruiter/jobs", recruiter, dict(title="Smoke test role",
               description="Java and React", employmentType="FULL_TIME", remoteType="REMOTE"), "POST")
    job_id = job["id"]
    try:
        assert call("jobs/" + job_id)["title"] == job["title"]
        call("candidate/saved/" + job_id, candidate, method="PUT")
        assert job_id in call("candidate/saved", candidate)
        payload = dict(jobId=job_id, coverLetter="Synthetic test application")
        app = call("candidate/applications", candidate, payload, "POST")
        call("candidate/applications", candidate, payload, "POST", 409)
        assert call("activity", recruiter)[0]["entity_id"] == app["id"]
        update = "recruiter/applications/" + app["id"] + "/status"
        for stage in ("UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED"):
            data = dict(status=stage)
            if stage == "INTERVIEW_SCHEDULED":
                data.update(scheduledAt=(dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=1)).isoformat(),
                            meetingLink="https://example.invalid/interview")
            assert call(update, recruiter, data, "PATCH")["status"] == stage
        activity = call("activity/" + app["id"], candidate)
        assert len(activity["events"]) == 4 and len(activity["interviews"]) == 1
        call("candidate/applications/" + app["id"] + "/withdraw", candidate, method="PATCH")
        assert not call("activity/" + app["id"], candidate)["interviews"]
    finally:
        call("recruiter/jobs/" + job_id + "/status?status=CLOSED", recruiter, method="PATCH")
    print("Portal smoke test passed")


if __name__ == "__main__":
    test_portal()
