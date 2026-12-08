// --- USER PROFILE TYPES ---
export interface UserProfile {
  name: string;
  role: string;
  avatar: string;
  bio: string;
  phone: string;
  location: string;
  socials: {
    linkedin: string;
    github: string;
  };
  stats: {
    attendance_rate: number;
    present: number;
    absent: number;
  };
  attendance_log: {
    date: string;
    class: string;
    status: string;
  }[];
  projects: {
    id: number;
    title: string;
    category: string;
    image: string;
    description: string;
  }[];
  certificates: {
    id: string;
    title: string;
    date: string;
    image: string;
  }[];
}

// --- COURSE & LEARNING TYPES ---

export interface Video {
  id: string;
  title: string;
  youtube_id?: string;
  url?: string;
  duration: string;
  type?: 'youtube' | 'drive' | 'gdrive'; 
}

export interface Module {
  title: string;
  videos: Video[];
}

export interface Batch {
  id: string;
  name: string;
}

export interface ArticleStep {
  title: string;
  content: string;
}

// Tipe Data Baru untuk Materi/Slides
export interface MaterialItem {
  id: string;
  title: string;
  url: string; // Google Drive Link
  type: 'pdf' | 'slide' | 'doc';
}

export interface CourseData {
  slug: string;
  title: string;
  description: string;
  instructor: string;
  thumbnail: string;
  progress: number;
  tabs: {
    overview: {
      about: string;
      tools: string[];
      audience?: string[];
    };
    preparation: {
      content_html: string;
      slides_id?: string; // Legacy, bisa dihapus nanti
      steps?: ArticleStep[];
    };
    // Tab Baru
    materials?: MaterialItem[];
    curriculum?: Module[];
  };
}

export interface CurriculumData {
  batches: Batch[];
  content: Record<string, Module[]>;
}

// --- NOTIFICATION TYPES (MODULE 2.1 - 2.5) ---
export interface NotificationItem {
  notif_id: number;
  title: string;
  message: string;
  type: string;
  source?: string;
  is_read: 'yes' | 'no';
  created_at: string;
}

export interface NotificationsListResponse {
  listData: NotificationItem[];
}

export interface NotificationCountResponse {
  unread_count: number;
}

// --- E-CERTIFICATE TYPES (MODULE 3) ---
export interface CourseCertificateListItem {
  course_id: number;
  course?: string;
  course_title?: string;
  full_name: string;
  achievement: string;
  issued: string;
  course_url: string;
  certificate_status: 'issued' | 'pending_review' | 'no_assignment' | string;
  status_message: string;
}

export interface CourseCertificateListResponse {
  listData: CourseCertificateListItem[];
}

export interface CourseCertificateDetailData {
  customer_id: number;
  full_name: string;
  achievement: string;
  issued: string;
  instructor_name: string;
  instructor_sign: string;
  course_url: string;
}

export interface CourseCertificateDetailResponse {
  detail: {
    success: boolean;
    data: CourseCertificateDetailData;
  };
}



// --- COURSE QUIZ TYPES (STUDENT SECTION QUIZ) ---
export interface SectionQuizItem {
  quiz_id: number;
  course_id: number;
  section_id: number;
  section_name?: string;
  title: string;
  description?: string;
  passing_score: number;
  time_limit: number;
  status: 'draft' | 'publish';
  highest_score?: number | string | null;
  attempts: number;
  is_passed: 0 | 1;
}

export interface QuizQuestionItem {
  question_id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  order_index: number;
}

export interface QuizDetailData {
  quiz: {
    quiz_id: number;
    owner_id?: number;
    course_id: number;
    section_id: number;
    section_name?: string;
    title: string;
    description?: string;
    passing_score: number;
    time_limit: number;
    status: 'draft' | 'publish';
    deleted?: string;
    created_at?: string;
    updated_at?: string;
  };
  questions: QuizQuestionItem[];
}

export interface QuizSubmitPayload {
  quiz_id: number;
  customer_id: number;
  course_id: number;
  answers: Record<string | number, 'a' | 'b' | 'c' | 'd'>;
}

export interface QuizSubmitResult {
  success: boolean;
  result_id: number;
  score: number;
  correct_count: number;
  total_questions: number;
  is_passed: 'yes' | 'no';
  attempt: number;
}

// --- QUIZ RESULT & REVIEW TYPES ---
export interface QuizQuestionReviewOption {
  id: string;
  text: string;
}

export interface QuizQuestionReviewItem {
  question_id: number;
  index: number;
  order_index?: number;
  question_text: string;
  question_type: 'multiple_choice' | 'true_false' | string;
  options: QuizQuestionReviewOption[];
  option_a: string;
  option_b: string;
  option_c?: string | null;
  option_d?: string | null;
  user_answer: string | null;
  correct_answer: string;
  is_answered: boolean;
  is_correct: boolean;
  points: number;
  points_earned: number;
  time_limit?: number;
}

export interface QuizResultDetail {
  result_id: number;
  quiz_id: number;
  quiz_title: string;
  quiz_description?: string;
  passing_score: number;
  customer_id: number;
  customer_name?: string;
  course_id: number;
  course_title?: string;
  score: number;
  correct_count: number;
  total_questions: number;
  is_passed: 'yes' | 'no';
  attempt: number;
  answers?: Record<string | number, string>;
  created_at?: string;
  updated_at?: string;
  questions: QuizQuestionReviewItem[];
}

export interface QuizAttemptHistoryItem {
  result_id: number;
  quiz_id: number;
  quiz_title: string;
  customer_id: number;
  course_id: number;
  score: number;
  correct_count: number;
  total_questions: number;
  is_passed: 'yes' | 'no';
  attempt: number;
  passing_score: number;
  created_at?: string;
}

export interface QuizResultTableItem {
  customer_id: number;
  nama: string;
  highest_score: string | number;
  attempts: number;
  is_passed: 0 | 1;
}

// --- SALES ADS REGISTRATION TYPES ---
export interface SalesAdsDetailItem {
  product_id: number;
  quantity: number;
}

export interface SalesAdsPayload {
  owner_id: number;
  user_id: number;
  pixel_id: string;
  sales_type_id: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  domicile: string;
  account_id: number;
  sales_detail: SalesAdsDetailItem[];
  notes: string;
  meta: string;
}

export interface SalesAdsResponse {
  success: boolean;
  message?: string;
  data?: {
    sales_id?: number | string;
    [key: string]: any;
  };
  sales_id?: number | string;
  wa_contact?: string;
  redirect_url?: string;
  payment_url?: string;
  [key: string]: any;
}

export interface CourseCategory {
  category_id: number;
  owner_id: number;
  category_name: string;
}

export interface CourseCategoryTableResponse {
  tableData: CourseCategory[];
  totalRecords: number;
  totalPages: number;
  currentPage: number;
}

// --- COURSE CURRICULUM & MATERIAL TYPES ---
export interface CourseCurriculumMaterial {
  material_id: number | string;
  title: string;
  type?: 'article' | 'document' | 'video' | 'quiz' | string;
  content_html?: string;
  file_url?: string;
  order_index?: number | null;
  status?: string; // 'published' | 'draft' | 'completed' | 'viewed' | 'locked'
  publish_status?: 'published' | 'draft' | string;
}

export interface CourseCurriculumSection {
  section_id: number | string;
  title: string;
  order_index?: number | null;
  status?: 'published' | 'draft' | string;
  materials?: CourseCurriculumMaterial[];
}

export interface CourseCurriculumProgressSummary {
  total_materials: number;
  completed_materials: number;
  percentage: number;
}

export interface CourseCurriculumDetail {
  course_id: number | string;
  title: string;
  progress_summary?: CourseCurriculumProgressSummary;
  curriculum: CourseCurriculumSection[];
}

export interface CourseCurriculumResponse {
  status: string;
  detail?: CourseCurriculumDetail;
}


