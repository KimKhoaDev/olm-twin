export interface OlmSubject {
  id: number;
  title: string;
}

export interface OlmCourse {
  id: number;
  name: string;
  grade: number;
  image?: string;
  description?: string;
  countCate?: number;
  totalContest?: number;
  total_star_course?: number;
  progressCourse?: number;
  doneLesson?: number;
  vip?: number;
  price?: number;
  subject_details?: {
    id: number;
    title: string;
    alias?: string;
  };
  categories?: OlmCategory[];
}

export interface OlmCategory {
  id: number;
  id_course?: number;
  is_olm?: number;
  done_lesson_child_cate?: number;
  id_subject?: number;
  title: string;
  type?: string | number;
  content?: string;
  content2?: string;
  json_content?: string;
  grade?: number;
  timedo?: number;
  canDoCate?: boolean;
  canRedoCate?: boolean;
  courseware?: { _id?: string | number; iduser?: string };
  childrens?: OlmCategory[];
  questions?: OlmQuestion[];
  questionsByPart?: {
    title?: string;
    questions?: OlmQuestion[];
    childSections?: { title?: string; questions?: OlmQuestion[] }[];
  }[];
  static?: {
    _id?: string;
    score_10?: number;
    score?: number;
    correct?: number;
    wrong?: number;
    missed?: number;
    time_spent?: number;
    star?: number;
    time_init?: string;
  };
}

export interface OlmQuestion {
  id: number;
  q_type?: string | number;
  level?: number;
  score?: number;
  static_title?: string;
  json_content?: string;
}

export interface OlmUser {
  _id?: string;
  id_user?: string;
  name?: string;
  username?: string;
  email?: string;
  totalFriends?: number;
  grades?: number[];
  iVIP?: number | boolean;
  iTeacher?: number | boolean;
  iAdmin?: number | boolean;
  starAllYearOfUser?: number;
  avatarInfo?: { image?: string };
  statUser?: { count_stat2?: number; total_score?: number };
  listAmountMedal?: Record<string, number>;
  user_info_login?: {
    vip_info?: { vip_day?: number };
    primaryVip?: { title?: string; remainingDay?: number };
  };
  school?: { _id?: string; title?: string; location?: string; level?: string };
}

export interface OlmClassGroup {
  _id: number | string;
  id_school?: number;
  name: string;
  group_name?: string;
  countStudent?: number;
  grade?: number;
  zoom?: string;
  meet?: string;
  user?: {
    _id?: string;
    username?: string;
    id_user?: string;
    name?: string;
    avatarInfo?: { image?: string };
  };
}

export interface OlmClassStudent {
  id_group?: number;
  iduser?: string;
  name?: string;
  username?: string;
  user?: { avatarInfo?: { image?: string } };
}

export interface OlmClassTeacher {
  _id?: string;
  iduser?: string;
  role?: string;
  subjects?: Array<{ id?: number; title?: string }>;
  user?: {
    _id?: string;
    id_user?: string;
    name?: string;
    username?: string;
    avatarInfo?: { image?: string };
  };
}

export interface OlmClassCourseware {
  _id?: string;
  subject?: number | string;
  id_group?: number;
  id_skill?: number;
  countDone?: number;
  countStudentAssigned?: number;
  _url?: string;
  url?: string;
  title?: string;
  expired?: string | number;
  created?: string | number;
  timed?: string | number;
  heading?: string;
  subject_detail?: { title?: string };
  cate?: {
    id?: number;
    id_course?: number;
    title?: string;
    grade?: number;
    type?: string | number;
    canDoCate?: boolean;
  };
  group?: {
    _id?: string | number;
    grade?: number;
    name?: string;
  };
  static?: {
    _id?: string;
    score?: number;
    score_10?: number;
    star?: number;
    labelStatic?: string;
  };
}

export interface OlmMessage {
  _id: string;
  _from?: string;
  from_name?: string;
  from_avatar?: string;
  id_group?: string;
  message?: string;
  date_sent?: string;
  timed?: string;
}

export interface OlmDiscussPost {
  _id: string;
  id?: number;
  title?: string;
  json_content?: string;
  answers?: number;
  timed?: string;
  id_subject?: number;
  id_grade?: number;
  like?: number;
  feature?: number;
  user?: {
    username?: string;
    _id?: string;
    id_user?: string;
    name?: string;
    iVIP?: number | boolean;
    avatarInfo?: { image?: string };
  };
}

export interface OlmDiscussComment {
  id?: number;
  _id: string;
  json_content?: string;
  like?: number;
  isLike?: boolean;
  timed?: string;
  user?: {
    username?: string;
    _id?: string;
    id_user?: string;
    iTeacher?: number | boolean;
    name?: string;
    iVIP?: number | boolean;
    avatarInfo?: { image?: string };
  };
}

export interface OlmNotification {
  _id: string;
  title_message?: string;
  message?: string;
  viewed?: boolean | number;
  timed?: string;
  content_type?: string;
  id_discuss_post?: string;
  id_courseware?: number;
  user_fromuser?: {
    _id?: string;
    username?: string;
    name?: string;
  };
}

export interface OlmVipPackage {
  _id: string;
  name?: string;
  duration?: string | number;
  price?: number;
  promotion_price?: number;
}

export interface OlmFriend {
  _id: string;
  iduser?: string;
  idfriend?: string;
  friend_name?: string;
  friend_username?: string;
  friendTmp?: {
    _id?: string;
    username?: string;
    id_user?: string;
    name?: string;
    iTeacher?: number | boolean;
    avatarInfo?: { image?: string };
  };
}

export interface OlmRecentStat {
  score_10?: number;
  cate?: {
    id: number;
    title: string;
    type?: string | number;
    content?: string;
    grade?: number;
    id_subject?: number;
    id_course?: number;
    canDoCate?: boolean;
    courseware?: { _id?: string; iduser?: string; expired?: string };
    static?: { time_init?: string };
  };
}

export interface OlmNewsPost {
  id: number | string;
  title: string;
  des?: string;
  create_time?: string;
  image?: string;
}

export interface OlmTrafficLog {
  id: string;
  timestamp: string;
  operationName: string;
  endpoint: string;
  status: number;
  durationMs: number;
  variables: Record<string, unknown>;
  ok: boolean;
  error?: string;
  preview: string;
}

export interface OlmMessageGroup {
  _id: string;
  last_message?: string;
  last_message_from?: string;
  read?: boolean;
  timed?: string;
  group?: {
    avt?: string;
    name?: string;
    unread?: number;
    last_message?: string;
    timed?: string;
  };
}

export interface OlmCollection {
  _id: string;
  title?: string;
  countItems?: number;
  type?: string | number;
}

export interface OlmCollectionItem {
  _id: string;
  cate?: {
    id: number;
    id_course?: number;
    title: string;
    grade?: number;
    type?: string | number;
    timedo?: number;
  };
}

export type AppTab =
  | 'dashboard'
  | 'courses'
  | 'materials'
  | 'assignments'
  | 'qa'
  | 'room'
  | 'profile';
