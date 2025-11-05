// src/components/dashboard/QAPage.tsx
import React, { useState, useEffect } from 'react';
import { Presentation, MessageSquare, PlusCircle } from 'lucide-react';
import qaService, { QAQuestion } from '../../services/qaService';
import { User, ClassInfo } from '../../types';
import QuestionDetailModal from '../modals/QuestionDetailModal';
import QuestionAddModal from '../modals/QuestionAddModal';

interface QAPageProps {
    currentUser: User | null;
    classes: ClassInfo[];
}

export const QAPage: React.FC<QAPageProps> = ({ currentUser, classes }) => {
    const [questions, setQuestions] = useState<QAQuestion[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const [selectedQuestion, setSelectedQuestion] = useState<QAQuestion | null>(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    useEffect(() => {
        const fetchQuestions = async () => {
            try {
                setLoading(true);
                const data = await qaService.getQuestions();
                setQuestions(data);
            } catch (err) {
                setError("Không thể tải danh sách câu hỏi.");
            } finally {
                setLoading(false);
            }
        };
        fetchQuestions();
    }, []);

    const handleQuestionCreated = (newQuestion: QAQuestion) => {
        setQuestions(prevQuestions => [newQuestion, ...prevQuestions]);
        setIsAddModalOpen(false);
    };

    const handleQuestionDeleted = (deletedId: string) => {
        setQuestions(prev => prev.filter(q => q.id !== deletedId));
    };

    return (
        <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <Presentation size={28} />
                        Hỏi & Đáp Lớp học
                    </h1>
                    <p className="text-gray-500 mt-1">Nơi giải đáp các thắc mắc về học thuật và khóa học.</p>
                </div>
                <button 
                    onClick={() => setIsAddModalOpen(true)}
                    className="mt-4 md:mt-0 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                    <PlusCircle size={16} /> Đặt câu hỏi mới
                </button>
            </div>

            <div className="bg-white rounded-lg shadow-md border border-gray-200">
                <div className="p-4 border-b">
                    <h3 className="font-semibold text-gray-800">Danh sách câu hỏi</h3>
                </div>
                {loading ? (
                    <div className="p-8 text-center text-gray-500">Đang tải...</div>
                ) : error ? (
                    <div className="p-8 text-center text-red-600">{error}</div>
                ) : questions.length === 0 ? (
                    <div className="p-8 text-center text-gray-500">Chưa có câu hỏi nào.</div>
                ) : (
                    <ul className="divide-y divide-gray-200">
                        {questions.map(q => (
                            <li 
                                key={q.id} 
                                className="p-4 hover:bg-gray-50 cursor-pointer"
                                onClick={() => setSelectedQuestion(q)}
                            >
                                <div className="flex items-center justify-between">
                                    <h4 className="font-semibold text-blue-700">{q.title}</h4>
                                    <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                                        q.status === 'OPEN' ? 'bg-yellow-100 text-yellow-800' :
                                        q.status === 'ANSWERED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                    }`}>{q.status}</span>
                                </div>
                                <p className="text-sm text-gray-600 mt-1 truncate">{q.content}</p>
                                <div className="text-xs text-gray-400 mt-2">
                                    <span>Hỏi bởi: {q.created_by}</span> | <span>Ngày: {new Date(q.created_at).toLocaleDateString('vi-VN')}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* ✅ FIX HERE: Truyền vào `questionId` thay vì cả object `question` */}
            {selectedQuestion && (
                <QuestionDetailModal 
                    questionId={selectedQuestion.id} 
                    onClose={() => setSelectedQuestion(null)}
                    onQuestionDeleted={handleQuestionDeleted}
                    currentUser={currentUser}
                />
            )}

            {isAddModalOpen && (
                <QuestionAddModal 
                    onClose={() => setIsAddModalOpen(false)} 
                    onSave={handleQuestionCreated}
                    classes={classes}
                />
            )}
        </div>
    );
};