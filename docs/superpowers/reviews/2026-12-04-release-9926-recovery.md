# 0.99.26 Windows build recovery

## Evidence

Original release source: `89e1ed3e4b2eaaebc58222c68c0369a57b4d13b3`, run `47366054206`.

- Independent full verification, Linux and macOS completed successfully.
- Windows attempt 1 failed with `NATIVE_BUILD_TIMEOUT` in native toolchain discovery/build. A single failed-job retry was accepted after the original macOS run completed.
- Attempt 2 failed explicitly in Visual Studio discovery: `vswhere.exe ETIMEDOUT`, from `prepare-windows-image-crt.cjs`. The OneNote worker had already compiled successfully. The moving `windows-latest` runner environment is the common failing boundary; no application or source-level compiler error was reported.
- Original run artifacts are unambiguous and unexpired: `release-macos` (15860069822) and `release-linux` (15856833698). Actual API evidence passed the source job/artifact assertions and is saved at `work/release-9926-review/reuse-evidence.json`.

## Recovery

Pin Windows to `windows-2022` with its existing VS2022 toolchain. Do not remove any runtime, import worker or verification step, and do not increase/disable existing time limits to conceal a failure.

Add an optional checked recovery input to the existing workflow so a Windows-only recovery can combine its fresh Windows package with the completed macOS/Linux artifacts. The prepare gate verifies the previous source run, latest successful verification/platform jobs, exact package version, unexpired unambiguous artifacts and an ancestor comparison. It rejects every production or packaging source change, including renamed source files. Only this recovery workflow, its validator/tests and review notes may differ.

The publish job downloads only the named old macOS/Linux artifacts, so old Windows files cannot replace the fresh Windows package. Existing full asset validation remains before normal/latest publication. API access uses the workflow's scoped token; no token or toolchain environment is printed or persisted.

## Validation and authorization

User explicitly requested publication; this limited build recovery is necessary to finish that authorized action. Targeted recovery/workflow/asset tests: 5 passed. TypeScript check passed. Production application and package metadata are unchanged from the fully tested release source (365 files / 1,528 tests, full build and browser checks). The recovery workflow will independently run the expanded full suite again before publication. No installer is executed, and the unrelated startup diagnostic file remains untracked.
