import base64
import json
import os
import subprocess
import sys
from urllib.parse import quote


REPOSITORY = "PixelmonPRO/PixelmonPRO"
MESSAGES = {
    "light": (
        "chore(profile): change the light over the skyline",
        "Keep the flight banner and lake in sync with the Moscow clock and seasonal events.",
    ),
    "update": (
        "chore(profile): refresh contribution calendar",
        "Update the calendar, album and lake from the latest GitHub contribution data.",
    ),
}
SIGNOFF = "Signed-off-by: github-actions[bot] <41898282+github-actions[bot]@users.noreply.github.com>"


def git(*args):
    return subprocess.check_output(["git", *args])


def api(endpoint, payload, method="POST"):
    result = subprocess.run(
        ["gh", "api", "--method", method, f"repos/{REPOSITORY}/git/{endpoint}", "--input", "-"],
        input=json.dumps(payload).encode(), stdout=subprocess.PIPE, check=True, timeout=90,
    )
    return json.loads(result.stdout)


def staged_files(parent):
    diff = git("diff", "--cached", "--raw", "--no-abbrev", "--no-renames", "-z", parent)
    fields = iter(diff.removesuffix(b"\0").split(b"\0") if diff else [])
    for header in fields:
        old_mode, mode, _, blob, status = header.decode().split()
        path = next(fields).decode()
        if status == "D":
            yield {"path": path, "type": "blob", "mode": old_mode[1:], "sha": None}
            continue
        if status not in ("A", "M") or mode != "100644":
            raise ValueError(f"Unexpected staged change: {path}")
        data = git("cat-file", "blob", blob)
        entry = {"path": path, "type": "blob", "mode": mode}
        if b"\0" in data:
            result = api("blobs", {"encoding": "base64", "content": base64.b64encode(data).decode()})
            if result["sha"] != blob:
                raise ValueError(f"Uploaded blob differs from index: {path}")
            entry["sha"] = blob
        else:
            entry["content"] = data.decode()
        yield entry


def publish(job, branch):
    title, detail = MESSAGES[job]
    git("diff", "--cached", "--check")
    parent = git("rev-parse", "HEAD").decode().strip()
    base_tree = git("rev-parse", f"{parent}^{{tree}}").decode().strip()
    tree = git("write-tree").decode().strip()
    if tree == base_tree:
        print("No profile changes.")
        return

    entries = list(staged_files(parent))
    remote = api("trees", {"base_tree": base_tree, "tree": entries})
    if remote["sha"] != tree:
        raise ValueError("Remote tree differs from the staged profile")

    commit = api("commits", {
        "message": f"{title}\n\n{detail}\n\n{SIGNOFF}",
        "parents": [parent],
        "tree": tree,
    })
    verification = commit["verification"]
    if verification["verified"] is not True or verification["reason"] != "valid":
        raise ValueError(f"GitHub did not verify the commit: {verification['reason']}")
    sha = commit["sha"]
    ref = api(f"refs/heads/{quote(branch, safe='/')}", {"sha": sha, "force": False}, method="PATCH")
    if ref["object"]["sha"] != sha:
        raise ValueError("Branch did not advance to the verified commit")
    print(f"Published verified {job} commit {sha} on {branch} ({len(entries)} files).")


if __name__ == "__main__":
    branch = git("branch", "--show-current").decode().strip()
    if (os.environ.get("GITHUB_REPOSITORY") != REPOSITORY or not os.environ.get("GH_TOKEN")
            or not branch or os.environ.get("GITHUB_REF") != f"refs/heads/{branch}"):
        raise SystemExit("Expected a GitHub Actions token and a checkout of the triggering profile branch")
    publish(sys.argv[1], branch)
