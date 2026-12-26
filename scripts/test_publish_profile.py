import base64
import io
import os
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

from publish_profile import git, publish


class SignedProfileTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        index = patch.dict(os.environ, GIT_INDEX_FILE=str(Path(temp.name) / "index"))
        index.start()
        self.addCleanup(index.stop)
        git("read-tree", "HEAD")
        remote = patch("publish_profile.api")
        self.api = remote.start()
        self.addCleanup(remote.stop)

    def stage(self, path, source):
        blob = git("rev-parse", f"HEAD:{source}").decode().strip()
        git("update-index", "--add", "--cacheinfo", "100644", blob, path)
        return blob

    def test_no_change_makes_no_api_requests(self):
        with redirect_stdout(io.StringIO()):
            publish("light", "main")
        self.api.assert_not_called()

    def test_staged_binary_text_and_deletion_make_one_verified_commit(self):
        blob = self.stage("assets/sky/visit-now.png", "assets/flight-still.png")
        self.stage("README.md", "FLIGHT.md")
        git("update-index", "--force-remove", "--", "assets/flight-still.png")
        tree = git("write-tree").decode().strip()
        verified = {"verified": True, "reason": "valid"}
        self.api.side_effect = [
            {"sha": blob}, {"sha": tree}, {"sha": "signed", "verification": verified},
            {"object": {"sha": "signed"}},
        ]
        with redirect_stdout(io.StringIO()):
            publish("update", "main")
        upload, build, commit, advance = self.api.call_args_list
        self.assertEqual(base64.b64decode(upload.args[1]["content"]), git("cat-file", "blob", blob))
        entries = {entry["path"]: entry for entry in build.args[1]["tree"]}
        self.assertEqual(entries["assets/sky/visit-now.png"]["sha"], blob)
        self.assertEqual(entries["README.md"]["content"].encode(), git("show", "HEAD:FLIGHT.md"))
        self.assertIsNone(entries["assets/flight-still.png"]["sha"])
        self.assertEqual(set(commit.args[1]), {"message", "tree", "parents"})
        self.assertEqual(commit.args[1]["parents"], [git("rev-parse", "HEAD").decode().strip()])
        self.assertEqual(commit.args[1]["tree"], tree)
        self.assertEqual(advance.args, ("refs/heads/main", {"sha": "signed", "force": False}))
        self.assertEqual(advance.kwargs, {"method": "PATCH"})

    def test_different_tree_is_rejected_before_commit(self):
        self.stage("README.md", "FLIGHT.md")
        self.api.return_value = {"sha": "wrong"}
        with self.assertRaises(ValueError):
            publish("light", "main")
        self.assertEqual(self.api.call_count, 1)

    def test_invalid_or_missing_signature_never_moves_the_branch(self):
        self.stage("README.md", "FLIGHT.md")
        tree = git("write-tree").decode().strip()
        for valid, reason in ((False, "unsigned"), (False, "invalid"), (True, "unknown_key")):
            with self.subTest(reason=reason):
                self.api.reset_mock()
                self.api.side_effect = [
                    {"sha": tree}, {"sha": "bad", "verification": {"verified": valid, "reason": reason}},
                ]
                with self.assertRaises(ValueError):
                    publish("light", "main")
                self.assertEqual([c.args[0] for c in self.api.call_args_list], ["trees", "commits"])
