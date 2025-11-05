// src/services/qaService.ts
import api from "./axiosClient";

export interface QAAnswer {
  id: string;
  question_id: string;
  content: string;
  is_best_answer?: boolean;
  created_by: string;
  created_at?: string;
}

export interface QAQuestion {
  id: string;
  title: string;
  content: string;
  class_code?: string;
  course_id?: string;
  tags?: string[];
  status: 'OPEN' | 'CLOSED' | 'ANSWERED';
  created_by: string;
  created_at: string;
  answers?: QAAnswer[];
}

// Interface cho payload khi cập nhật câu hỏi
export interface UpdateQuestionPayload {
  title: string;
  content: string;
  tags?: string[];
}

const qaService = {
  // === Questions ===

  /** Lấy danh sách tất cả câu hỏi */
  getQuestions: async (): Promise<QAQuestion[]> => {
    const res = await api.get("/qa/questions");
    // backend may return rows or data
    return res.data?.rows ?? res.data ?? [];
  },

  /** Lấy chi tiết một câu hỏi (bao gồm các câu trả lời) */
  getQuestionDetails: async (id: string): Promise<QAQuestion> => {
    const res = await api.get(`/qa/questions/${encodeURIComponent(id)}`);
    return res.data;
  },

  /** Tạo một câu hỏi mới */
  createQuestion: async (payload: { title: string; content: string; class_code?: string; tags?: string[] }): Promise<QAQuestion> => {
    try {
      const res = await api.post("/qa/questions", payload);
      return res.data;
    } catch (err: any) {
      // normalize error handling: surface 401 clearly so UI can prompt login
      if (err?.response?.status === 401) {
        // throw a more useful error for UI
        const message = err?.response?.data?.message || "Bạn cần đăng nhập để gửi câu hỏi (401).";
        const e = new Error(message);
        (e as any).status = 401;
        throw e;
      }
      // other errors: include backend message if present
      const message = err?.response?.data?.message || err?.message || "Lỗi khi tạo câu hỏi";
      const e = new Error(message);
      throw e;
    }
  },

  /** Cập nhật nội dung một câu hỏi */
  updateQuestion: async (id: string, payload: UpdateQuestionPayload): Promise<void> => {
    await api.put(`/qa/questions/${encodeURIComponent(id)}`, payload);
  },

  /** Cập nhật trạng thái của một câu hỏi */
  updateQuestionStatus: async (id: string, status: 'OPEN' | 'CLOSED' | 'ANSWERED'): Promise<void> => {
    await api.put(`/qa/questions/${encodeURIComponent(id)}/status`, { status });
  },

  /** Xóa một câu hỏi (và tất cả câu trả lời liên quan) */
  deleteQuestion: async (id: string): Promise<void> => {
    await api.delete(`/qa/questions/${encodeURIComponent(id)}`);
  },

  // === Answers ===

  /** Gửi một câu trả lời mới cho một câu hỏi */
  postAnswer: async (questionId: string, content: string): Promise<QAAnswer> => {
    const res = await api.post("/qa/answers", { question_id: questionId, content });
    return res.data;
  },

  /** Xóa một câu trả lời */
  deleteAnswer: async (id: string): Promise<void> => {
    await api.delete(`/qa/answers/${encodeURIComponent(id)}`);
  },
};

export default qaService;
