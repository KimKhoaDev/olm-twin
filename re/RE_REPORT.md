# OLM v2.0.0 (Build 95) Reverse Engineering Report

Source artifact: `/Users/idk/Downloads/OLM_2.0.0_APKPure.xapk`
- Package: `vn.olm.olmapp`
- Version: `2.0.0` (versionCode `95`, minSdk `24`, targetSdk `36`)
- Framework: Flutter AOT (`libapp.so` 19,923,848 bytes, `libflutter.so` 11,747,864 bytes, ARM64-v8a)
- Architecture: Clean Architecture (`app/`, `data/`, `domain/`, `presentation/` — 523 `package:olm/*` modules extracted into `re/extracted/modules.txt`)

## Verified Facts Extracted from `libapp.so` & APK

### 1. Visual & Audio Assets (`public/assets/`)
- Extracted 284 files from `vn.olm.olmapp.apk/assets/flutter_assets/assets/` and `icon.png` from XAPK root.
- App icon & logo: `assets/icons/app/olm.svg` (brand colors `#5252FF` indigo-blue and `#FC6803` orange).
- Bottom navigation icons (`assets/icons/app/`):
  - `dashboard.svg` / `dashboard-selected.svg`
  - `course.svg` / `course-selected.svg`
  - `learning-materials.svg` / `learning-materials-selected.svg`
  - `assignment.svg` / `assignment-selected.svg`
  - `question.svg` / `question-selected.svg`
  - `room.svg` / `room-selected.svg` (`room-2.svg`, `room-selected-2.svg`)
  - `profile.svg` / `profile-selected.svg`
- Achievement rank icons (`assets/icons/achievement/`): `rank-preschool.png`, `rank-newbie.png`, `rank-diligent.png`, `rank-wise.png`, `rank-master.png`, `rank-grandmaster.png`, `rank-champion.png`.
- Lottie animations (`assets/animations/`): `loading.json`, `emoji-face-star.json`, `emoji-party.json`, `emoji-sad.json`, `emoji-wink.json`.
- Quiz feedback audio (`assets/audio/`): `correct.mp3`, `wrong.mp3`.

### 2. Verified Server Endpoints
- Primary GraphQL API: `https://beta.olm.vn/graphql` (verified live HTTP 200 `application/json`, `access-control-allow-origin: *`; `listSubject` and `recommendCourses` respond with real production data).
- SSO / Account Portal: `https://account.olm.vn` (uses PKCE OAuth / WebView flow with `code_challenge`, `code_challenge_method`, `code_verifier`, `app_redirect_uri`, and deep-link callbacks `olmapp://social/callback` and `vn.olm.olmapp://social/callback`). Live `curl` probe observed HTTP 403 `cf-mitigated: challenge` (Cloudflare anti-bot challenge for non-browser clients).
- WebView base: `https://beta.olm.vn/webview`
- Question JSON-to-HTML converters: `https://convert.olm.vn/question/json2html`, `https://convert8.olm.vn/question/json2html`, `https://convert150.olm.vn/question/json2html`
- TTS audio: `https://cdn2.olm.vn/tospeech.php?text=`
- File upload: `https://olm.vn/upload-file-v2?access_token=`
- Main site & support: `https://olm.vn`, `https://olm.vn/bg/hotroolm`, `https://olm.vn/tin-tuc/Chinh-sach-rieng-tu`

### 3. Extracted GraphQL Operations
- 136 complete brace-balanced GraphQL operations extracted to `re/extracted/graphql_full.txt`, including:
  - Auth/User: `checkTokenAuth`, `v2GetUser`, `updateUser`, `updatePassword`, `sendMailForgetPassword`, `registerAccount`, `registerAccount2`, `checkUsernameExists`
  - Courses & Lessons: `listSubject`, `recommendCourses`, `v2ListSubjectNew`, `courses`, `getListMyCourse`, `getCourse`, `getCategory`, `listQuestionsByIds`, `getRelatedLessons`
  - Statistics & Assignments: `listRecentStatistics`, `statistics`, `saveStatistic`, `listClassesCourseware`, `getClassesCourseware`
  - Q&A (Discuss): `listSubjectDiscuss`, `listDiscussPost`, `getDiscussPost`, `listDiscussComment`, `listDiscussRelatedPost`, `createDiscussPost`, `createDiscussComment`, `createDiscussActionPost`
  - Classes (Lớp học): `listGroupOfStudent`, `listClassesGroup`, `getClasses`, `listStudentsOfGroupIds`, `listTeacherOfGroup`, `listParentsOfGroup`, `createStudentCheckin`, `listCheckinOfGroup`, `messageGroups`, `messages`
  - Notifications & News: `v2_notis`, `countNoti`, `ListNotifyOfUser`, `listPost`, `v2getListDetailPackageVip`

## Unknowns / Requiring Live Browser or Device Token
- Exact OAuth2 `client_id` / query parameters sent to `https://account.olm.vn` inside the Flutter WebView/Custom Tab (was not emitted as a single contiguous URL literal in `libapp.so`; `account.olm.vn` itself is Cloudflare-protected for non-browser clients).
- Exact GraphQL input enum/field schemas for filtered queries where variables are typed as server-side input objects (`CourseFilter`, `DiscussPostFilter`, `ClassesGroupFilter`, `FilterNoti`) unless probed or captured from live traffic.
- Mitigation built into the twin app: direct real-time connection to `https://beta.olm.vn/graphql` + OLM WebView/Browser login helper & Bearer/access_token session import + built-in GraphQL & HTTP Inspector drawer.
