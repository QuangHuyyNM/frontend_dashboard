// src/components/modals/QuestionDetailModal.tsx
import React, { useState, useEffect } from "react";
import { Modal } from "../common/Modal";
import qaService, { QAQuestion, QAAnswer } from "../../services/qaService";
import { User } from "../../types";
import { Loader2, AlertTriangle, Send, Trash2, UserCircle } from "lucide-react";

interface Props {
    questionId: string;
    onClose: () => void;
    onQuestionDeleted: (id: string) => void;
    currentUser: User | null;
}

const hasPermission = (user: User | null, requiredRoles: string[]) => {
    if (!user || !user.role) return false;
    return requiredRoles.includes(user.role);
};

// Helper an toàn format ngày (nhận string | undefined | null)
const formatDateTime = (d?: string | null) => {
    if (!d) return ""; // trả chuỗi rỗng nếu không có ngày
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return String(d); // nếu chuỗi không parse được, trả về raw
    return dt.toLocaleString("vi-VN");
};

const QuestionDetailModal: React.FC<Props> = ({ questionId, onClose, onQuestionDeleted, currentUser }) => {
    const [question, setQuestion] = useState<QAQuestion | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [newAnswer, setNewAnswer] = useState("");
    const [isPosting, setIsPosting] = useState(false);

    const canAnswer = hasPermission(currentUser, ['TEACHER', 'ACADEMIC', 'CEO', 'ADMIN']);
    const canDelete = hasPermission(currentUser, ['ACADEMIC', 'CEO', 'ADMIN']);

    const fetchDetails = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await qaService.getQuestionDetails(questionId);
            setQuestion(data);
        } catch (err) {
            setError("Không thể tải chi tiết câu hỏi.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (questionId) {
            fetchDetails();
        }
    }, [questionId]);

    const handlePostAnswer = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newAnswer.trim()) return;

        setIsPosting(true);
        try {
            await qaService.postAnswer(questionId, newAnswer);
            setNewAnswer("");
            await fetchDetails();
        } catch (err) {
            alert("Gửi trả lời thất bại.");
        } finally {
            setIsPosting(false);
        }
    };

    const handleDeleteQuestion = async () => {
        if (window.confirm("Bạn có chắc muốn xóa vĩnh viễn câu hỏi này và tất cả câu trả lời?")) {
            try {
                await qaService.deleteQuestion(questionId);
                onQuestionDeleted(questionId);
                onClose();
            } catch (err) {
                alert("Xóa câu hỏi thất bại.");
            }
        }
    };

    return (
        <Modal title="Chi tiết câu hỏi" onClose={onClose}>
            {loading ? (
                <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /></div>
            ) : error ? (
                <div className="p-8 text-center text-red-500">{error}</div>
            ) : question && (
                <div className="space-y-6">
                    {/* Question Content */}
                    <div>
                        <span className="text-xs px-2 py-1 font-semibold rounded-full bg-yellow-100 text-yellow-800">{question.status}</span>
                        <h2 className="text-xl font-bold mt-2">{question.title}</h2>
                        <p className="text-sm text-gray-500">Hỏi bởi {question.created_by} vào {formatDateTime(question.created_at)}</p>
                        <p className="mt-4 text-gray-700 whitespace-pre-wrap">{question.content}</p>
                    </div>

                    {/* Answers List */}
                    <div className="border-t pt-4 space-y-4">
                        <h3 className="font-semibold text-gray-800">Các câu trả lời ({question.answers?.length || 0})</h3>
                        {question.answers && question.answers.length > 0 ? (
                            question.answers.map((answer: QAAnswer) => (
                                <div key={answer.id} className="p-3 bg-gray-50 rounded-lg border">
                                    <p className="text-gray-700 whitespace-pre-wrap">{answer.content}</p>
                                    <p className="text-xs text-gray-500 mt-2 text-right">
                                        Trả lời bởi {answer.created_by} vào {formatDateTime(answer.created_at)}
                                    </p>
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-gray-500">Chưa có câu trả lời nào.</p>
                        )}
                    </div>

                    {/* Post Answer Form */}
                    {canAnswer && (
                        <form onSubmit={handlePostAnswer} className="border-t pt-4">
                            <h3 className="font-semibold text-gray-800 mb-2">Gửi câu trả lời của bạn</h3>
                            <textarea
                                value={newAnswer}
                                onChange={(e) => setNewAnswer(e.target.value)}
                                placeholder="Nhập nội dung trả lời..."
                                rows={4}
                                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                                disabled={isPosting}
                            />
                            <div className="flex justify-end mt-2">
                                <button type="submit" disabled={isPosting || !newAnswer.trim()} className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50">
                                    {isPosting ? <><Loader2 className="animate-spin" size={16} /> Đang gửi...</> : <><Send size={16} /> Gửi trả lời</>}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Delete Question Button */}
                    {canDelete && (
                         <div className="border-t pt-4 flex justify-end">
                             <button onClick={handleDeleteQuestion} className="text-sm text-red-600 hover:text-red-800 font-semibold flex items-center gap-2">
                                <Trash2 size={14}/> Xóa câu hỏi này
                             </button>
                         </div>
                    )}
                </div>
            )}
        </Modal>
    );
};

export default QuestionDetailModal;
