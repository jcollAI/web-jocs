# Kivorra recovery checkpoint

This branch stores recovery material. It is not a production branch and must not be deployed or merged as-is.

- `kivorra-mobile-menu.patch` is the tested navigation accessibility change. It applies to the archived comparison base `98cb026e5f945a1ea10463bb9b48c20adb572160`; that base is not included in this branch.
- The patch was tested locally in the English and Spanish routes at 320 px. Apply it only on a validated local recovery branch and rerun the tests there.
- The exact source of the later public release is still being recovered. Preserve the active Cloudflare deployment; verify game routes, daily challenges, guest play and rankings before approving a replacement.
- Save reviewed release source to GitHub before any future production upload, and record the commit and rollback version. Do not store credentials, user data or environment files.
