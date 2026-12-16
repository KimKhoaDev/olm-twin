/**
 * OLM v2.0.0 (build 95, vn.olm.olmapp) Endpoint & GraphQL Config
 * Provenance: Extracted directly from lib/arm64-v8a/libapp.so inside OLM_2.0.0_APKPure.xapk.
 * Any value not verified in the binary or live probe is explicitly marked UNKNOWN.
 */

export const OLM_BUILD_PROVENANCE = {
  packageName: 'vn.olm.olmapp',
  versionName: '2.0.0',
  versionCode: '95',
  sourceArtifact: 'lib/arm64-v8a/libapp.so',
} as const;

export const OLM_URLS = {
  graphqlDirect: 'https://beta.olm.vn/graphql',
  graphqlProxy: '/proxy/beta/graphql',
  accountPortal: 'https://account.olm.vn',
  webviewBase: 'https://beta.olm.vn/webview',
  json2html: 'https://convert.olm.vn/question/json2html',
  json2htmlProxy: '/proxy/convert/question/json2html',
  ttsAudio: 'https://cdn2.olm.vn/tospeech.php?text=',
  ttsAudioProxy: '/proxy/cdn2/tospeech.php?text=',
  uploadFileV2: 'https://olm.vn/upload-file-v2?access_token=',
  mainSite: 'https://olm.vn',
  supportUrl: 'https://olm.vn/bg/hotroolm',
  privacyUrl: 'https://olm.vn/tin-tuc/Chinh-sach-rieng-tu',
  appRedirectScheme: 'vn.olm.olmapp://social/callback',
  appRedirectAlt: 'olmapp://social/callback',
  oauthClientId: 'UNKNOWN' as const,
} as const;

export const OLM_QUERIES = {
  listSubject: `query listSubject($grade: Int, $id_school: Int, $access_token: String) {
  listSubject(grade: $grade, id_school: $id_school, access_token: $access_token) {
    id
    title
  }
}`,

  recommendCourses: `query recommendCourses($grades: [Int], $featured: Int = 1, $access_token: String) {
  recommendCourses(access_token: $access_token, grades: $grades, featured: $featured) {
    id
    name
    grade
    image
    description
    countCate
    totalContest
    total_star_course
    progressCourse
    subject_details {
      id
      title
      alias
    }
  }
}`,

  listSubjectDiscuss: `query listSubjectDiscuss($id_grade: Int) {
  listSubjectDiscuss(id_grade: $id_grade) {
    id
    name
  }
}`,

  v2getListDetailPackageVip: `query v2getListDetailPackageVip($durations: [String]!) {
  v2getListDetailPackageVip(durations: $durations) {
    _id
    name
    duration
    price
    promotion_price
  }
}`,

  listPost: `query listPost($filter: EntriesPostFilter) {
  listPost(filter: $filter) {
    id
    title
    des
    create_time
    image
  }
}`,

  getCourse: `query getCourse($id: Float!, $id_parent: Float = 0, $iduser: String, $access_token: String) {
  course: getCourse(id: $id, access_token: $access_token) {
    alias
    grade
    subject
    price
    name
    description
    vip
    image
    countCate
    countFreeContest
    total_star_course
    totalContest
    subject_details {
      alias
      title
      id
    }
    doneLesson(iduser: $iduser)
    progressCourse
    categories(id_parent: $id_parent) {
      id
      id_course
      is_olm
      done_lesson_child_cate(iduser: $iduser)
      id_subject
      title
      type
      content
      timedo
      canDoCate
      childrens {
        id
        id_course
        is_olm
        done_lesson_child_cate(iduser: $iduser)
        id_subject
        title
        type
        content
        grade
        timedo
        canDoCate
      }
    }
  }
}`,

  getCategory: `query getCategory($id: Float!, $id_courseware: Float, $access_token: String) {
  category: getCategory(id: $id, id_courseware: $id_courseware, access_token: $access_token) {
    _id
    id
    id_subject_qa
    grade
    type
    content
    content2
    content3
    id_parent
    title
    json_content
    json_content2
    json_content3
    id_subject
    timedo
    canDoCate
    canRedoCate
    courseware {
      _id
      iduser
    }
    static {
      _id
      score_10
      score
      correct
      wrong
      missed
      time_spent
      star
      time_init
    }
    questionsByPart {
      title
      questions {
        id
        id_course
        id_grade
        id_subject
        q_type
        level
        score
        static_title
        json_content
      }
      childSections {
        title
        questions {
          id
          q_type
          static_title
          json_content
        }
      }
    }
    questions {
      id
      id_course
      id_grade
      id_subject
      q_type
      level
      score
      static_title
      json_content
    }
  }
}`,

  v2GetUser: `query v2GetUser($access_token: String, $iduser: String) {
  v2GetUser(access_token: $access_token, iduser: $iduser) {
    _id
    id_user
    name
    avatarInfo {
      image
      _id
    }
    username
    email
    totalFriends
    grades
    iAdmin
    iCollaborator
    iCTV
    iCTVHS
    iVIP
    iTeacher
    iOLM
    iSchoolManagement
    starAllYearOfUser
    statUser {
      count_stat2
      total_score
    }
    listAmountMedal {
      medal_0
      medal_1
      medal_2
      medal_3
      medal_4
      medal_5
      medal_6
    }
    user_info_login {
      vip_info {
        vip_day
      }
      primaryVip {
        title
        remainingDay
      }
    }
    school {
      _id
      title
      location
      level
    }
    vip
  }
}`,

  getListMyCourse: `query getListMyCourse($filter: MyCourseFilter!, $pagination: Pagination, $access_token: String, $first: Int = 10, $after: String = "") {
  myCourses: getListMyCourse(filter: $filter, pagination: $pagination, access_token: $access_token, first: $first, after: $after) {
    edges {
      node {
        course {
          id
          name
          image
          grade
          description
          countCate
          totalContest
          total_star_course
          doneLesson
          progressCourse
          subject_details {
            id
            title
            alias
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`,

  listRecentStatistics: `query listRecentStatistics($access_token: String!) {
  listRecentStatistics(access_token: $access_token) {
    score_10
    cate {
      id
      title
      type
      content
      grade
      id_subject
      id_course
      canDoCate
      courseware {
        _id
        iduser
        expired
      }
      static {
        time_init
      }
    }
  }
}`,

  listGroupOfStudent: `query listGroupOfStudent($access_token: String!) {
  listGroupOfStudent(access_token: $access_token) {
    _id
    id_school
    name
    group_name
    countStudent
    grade
    zoom
    meet
    user {
      _id
      username
      id_user
      name
      avatarInfo {
        image
      }
    }
  }
}`,

  getClasses: `query getClasses($id: Float!, $access_token: String!, $is_listStudent: Boolean = false) {
  getClasses(id: $id, access_token: $access_token) {
    _id
    iduser
    name
    grade
    countStudent
    teacher
    listStudent @include(if: $is_listStudent) {
      iduser
      name
      username
      id_group
      name_group
      created
      roleboss
    }
    groupRole {
      role
      subjects {
        alias
        title
      }
      user {
        _id
        name
        username
        avatarInfo {
          image
        }
      }
    }
  }
}`,

  listStudentsOfGroupIds: `query listStudentsOfGroupIds($group_ids: [Float]!, $access_token: String) {
  listStudentsOfGroupIds(group_ids: $group_ids, access_token: $access_token) {
    id_group
    name
    iduser
    username
    user {
      avatarInfo {
        image
      }
    }
  }
}`,

  listTeacherOfGroup: `query listTeacherOfGroup($access_token: String!, $id_group: Float) {
  listTeacherOfGroup(access_token: $access_token, id_group: $id_group) {
    _id
    iduser
    id_group
    role
    subjects {
      id
      title
    }
    user {
      _id
      id_user
      name
      username
      avatarInfo {
        image
      }
    }
  }
}`,

  listClassesCourseware: `fragment CoursewareFragment on ClassesCourseware {
  _id
  subject
  id_group
  id_school
  id_skill
  countDone
  countStudentAssigned
  _url
  url
  title
  expired
  created
  timed
  heading
  subject_detail {
    title
  }
  cate {
    id
    id_course
    _id
    id_subject
    title
    grade
    type
    content
    timedo
    canDoCate
  }
  group {
    _id
    grade
    name
    countStudent
  }
  static {
    _id
    score
    id_cate
    type
    score_10
    star
    labelStatic
  }
}

query listClassesCourseware($filter: ClassesCoursewareFilter!, $pagination: Pagination, $access_token: String!, $first: Int = 10, $after: String = "") {
  coursewares: listClassesCourseware(filter: $filter, pagination: $pagination, access_token: $access_token, first: $first, after: $after) {
    edges {
      node {
        ...CoursewareFragment
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`,

  messages: `query messages($access_token: String!, $filter: MessageFilter!, $pagination: Pagination, $first: Int, $after: String, $before: String) {
  messages(access_token: $access_token, filter: $filter, pagination: $pagination, first: $first, after: $after, before: $before) {
    edges {
      node {
        _id
        _from
        from_name
        from_avatar
        id_group
        message
        read
        date_sent
        system
        timed
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`,

  createMessage: `mutation createMessage($access_token: String!, $formCreateMessage: FormCreateMessage!) {
  createMessage(access_token: $access_token, formCreateMessage: $formCreateMessage) {
    _id
    read
    timed
    group {
      _id
      name
      last_message
      last_message_from
      timed
    }
  }
}`,

  listDiscussPost: `query listDiscussPost($access_token: String!, $filter: DiscussPostFilter!, $first: Int = 10, $after: String, $pagination: Pagination) {
  listDiscussPost(access_token: $access_token, filter: $filter, first: $first, after: $after, pagination: $pagination) {
    edges {
      node {
        _id
        id
        title
        json_content
        answers
        timed
        id_subject
        id_grade
        like
        feature
        user {
          username
          _id
          id_user
          name
          iVIP
          avatarInfo {
            image
          }
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}`,

  getDiscussPost: `query getDiscussPost($_id: String!) {
  getDiscussPost(_id: $_id) {
    _id
    id
    json_content
    answers
    date
    timed
    id_subject
    id_grade
    user {
      _id
      username
      id_user
      name
      avatarInfo {
        image
      }
    }
  }
}`,

  listDiscussComment: `query listDiscussComment($filter: DiscussCommentFilter!, $first: Int = 10, $after: String, $access_token: String!) {
  listDiscussComment(filter: $filter, first: $first, after: $after, access_token: $access_token) {
    edges {
      node {
        id
        _id
        json_content
        like
        isLike(access_token: $access_token)
        timed
        user {
          username
          _id
          id_user
          iTeacher
          name
          iVIP
          avatarInfo {
            image
          }
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}`,

  createDiscussPost: `mutation createDiscussPost($formCreateDiscussPost: FormCreateDiscussPost!, $access_token: String!) {
  createDiscussPost(formCreateDiscussPost: $formCreateDiscussPost, access_token: $access_token) {
    id
    id_category
    iduser
    id_subject
    id_grade
  }
}`,

  createDiscussComment: `mutation createDiscussComment($formCreateDiscussComment: FormCreateDiscussComment!, $access_token: String!) {
  createDiscussComment(formCreateDiscussComment: $formCreateDiscussComment, access_token: $access_token) {
    _id
  }
}`,

  createDiscussActionPost: `mutation createDiscussActionPost($formCreateDiscussActionPost: FormCreateDiscussActionPost!, $access_token: String!) {
  createDiscussActionPost(formCreateDiscussActionPost: $formCreateDiscussActionPost, access_token: $access_token) {
    id
    typed
    iduser
  }
}`,

  v2_notis: `query v2_notis($access_token: String!, $pagination: Pagination, $filter: FilterNoti!, $after: String, $first: Int = 10, $before: String) {
  v2_notis(access_token: $access_token, filter: $filter, pagination: $pagination, after: $after, first: $first, before: $before) {
    edges {
      node {
        _id
        user_fromuser {
          _id
          username
          name
        }
        id_discuss_post
        touser
        content_type
        other
        message
        viewed
        view_date
        timed
        id_courseware
        title_message
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
  countNoti(access_token: $access_token, status: 0, filter: $filter)
}`,

  updateNoti: `mutation updateNoti($access_token: String!, $formUpdateNoti: FormUpdateNoti!) {
  updateNoti(formUpdateNoti: $formUpdateNoti, access_token: $access_token)
}`,

  countNoti: `query countNoti($access_token: String!, $status: Int = 0, $filter: FilterNoti) {
  countNoti(access_token: $access_token, status: $status, filter: $filter)
}`,

  fetchListFriend: `query fetchListFriend($filter: ListFriendFilter!, $pagination: Pagination, $access_token: String, $after: String, $first: Int = 10, $before: String, $last: Int, $id_friend: String) {
  fetchListFriend(filter: $filter, pagination: $pagination, access_token: $access_token, after: $after, first: $first, before: $before, last: $last) {
    edges {
      node {
        _id
        iduser
        idfriend
        friend_name
        friend_username
        total_invitations
        friendTmp {
          _id
          username
          id_user
          name
          iTeacher
          totalFriends
          avatarInfo {
            image
          }
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`,

  checkTokenAuth: `query checkTokenAuth($id_user: String!, $token: String!) {
  checkTokenAuth(id_user: $id_user, token: $token)
}`,

  saveStatistic: `mutation saveStatistic($formSaveStatistic: FormSaveStatistic!, $access_token: String!) {
  saveStatistic(formSaveStatistic: $formSaveStatistic, access_token: $access_token) {
    _id
  }
}`,

  checkUsernameExists: `query checkUsernameExists($username: String!) {
  checkUsernameExists(username: $username)
}`,

  registerAccount: `mutation registerAccount($data: FormRegisterAccount!) {
  registerResult: registerAccount(formRegisterAccount: $data) {
    status
    message
    extra
    user {
      _id
    }
  }
}`,

  sendMailForgetPassword: `mutation sendMailForgetPassword($email: String!, $username: String!) {
  sendMailForgetPassword(email: $email, username: $username) {
    _id
    id_user
    name
  }
}`,

  updatePassword: `mutation updatePassword($formUpdatePassword: FormUpdatePassword!, $access_token: String!) {
  updatePassword(formUpdatePassword: $formUpdatePassword, access_token: $access_token)
}`,

  messageGroups: `query messageGroups($access_token: String!, $pagination: Pagination, $after: String, $first: Int, $before: String) {
  messageGroups(access_token: $access_token, pagination: $pagination, after: $after, first: $first, before: $before) {
    edges {
      node {
        _id
        members
        last_message
        last_message_from
        read
        timed
        group {
          avt
          name
          unread
          last_message
          timed
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`,

  updateMessage: `mutation updateMessage($read_all: Boolean = true, $id_group: String, $access_token: String!) {
  updateMessage(read_all: $read_all, id_group: $id_group, access_token: $access_token)
}`,

  fetchCollection: `query fetchCollection($filter: FilterCollection!, $access_token: String!, $pagination: Pagination, $after: String, $first: Int, $before: String, $last: Int, $id_cate: Float) {
  fetchCollection(access_token: $access_token, filter: $filter, pagination: $pagination, after: $after, first: $first, before: $before, last: $last) {
    edges {
      node {
        _id
        countItems
        title
        type
        isCateInCollection(id_cate: $id_cate)
        cateItem(id_cate: $id_cate) {
          _id
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}`,

  listCollectionItem: `query listCollectionItem($filter: FilterCollectionItem!, $access_token: String!) {
  listCollectionItem(filter: $filter, access_token: $access_token) {
    edges {
      node {
        _id
        cate {
          id
          id_course
          title
          grade
          type
          content
          id_subject
          timedo
          canDoCate
        }
      }
    }
    pageInfo {
      endCursor
      hasNextPage
    }
  }
}`,

  createMyCollection: `mutation createMyCollection($access_token: String!, $formCreateMyCollection: FormCreateMyCollection!) {
  createMyCollection(access_token: $access_token, formCreateMyCollection: $formCreateMyCollection) {
    _id
    title
  }
}`,

  deleteCollectionItem: `mutation deleteCollectionItem($access_token: String!, $id_collection_item: String!) {
  deleteCollectionItem(access_token: $access_token, id_collection_item: $id_collection_item)
}`,

  createReportBugApp: `mutation createReportBugApp($formCreateReportBugApp: FormCreateReportBugApp!, $access_token: String) {
  createReportBugApp(formCreateReportBugApp: $formCreateReportBugApp, access_token: $access_token)
}`,
} as const;
