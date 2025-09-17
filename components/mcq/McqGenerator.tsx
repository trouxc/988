
import React, { useState, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader } from '../ui/Card';
import { Spinner } from '../ui/Spinner';
import { AcademicCapIcon, TrashIcon } from '../../constants';
import { generateMcqsFromPdf } from '../../services/geminiService';
import type { MCQ } from '../../types';

export const McqGenerator: React.FC = () => {
    const [file, setFile] = useState<File | null>(null);
    const [fileName, setFileName] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [mcqs, setMcqs] = useState<MCQ[] | null>(null);
    const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string | null>>({});
    const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});
    const [numQuestions, setNumQuestions] = useState<number>(5);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = event.target.files?.[0];
        if (selectedFile && selectedFile.type === 'application/pdf') {
            setFile(selectedFile);
            setFileName(selectedFile.name);
            setMcqs(null);
            setError(null);
            setRevealedAnswers({});
            setSelectedAnswers({});
        } else {
            setError('الرجاء اختيار ملف PDF صالح.');
            setFile(null);
            setFileName('');
        }
    };

    const handleGenerate = useCallback(async () => {
        if (!file) {
            setError('الرجاء رفع ملف أولاً.');
            return;
        }

        setLoading(true);
        setError(null);
        setMcqs(null);
        setRevealedAnswers({});
        setSelectedAnswers({});

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            try {
                const base64String = (reader.result as string).split(',')[1];
                const generatedMcqs = await generateMcqsFromPdf(base64String, numQuestions);
                
                const validMcqs = generatedMcqs.filter(mcq => 
                    mcq && 
                    mcq.questionText &&
                    mcq.options && 
                    Array.isArray(mcq.options) && 
                    mcq.options.length > 0 && 
                    mcq.options.every(opt => typeof opt === 'string' && opt.trim() !== '') &&
                    mcq.correctAnswer &&
                    mcq.options.includes(mcq.correctAnswer)
                );

                if (validMcqs.length === 0) {
                    setError('لم يتمكن الذكاء الاصطناعي من إنشاء أسئلة صالحة من هذا الملف. حاول مرة أخرى بملف مختلف.');
                } else {
                    setMcqs(validMcqs);
                }
            } catch (err: any) {
                setError(err.message || 'حدث خطأ غير متوقع أثناء إنشاء الأسئلة.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        reader.onerror = () => {
            setError('فشل في قراءة الملف.');
            setLoading(false);
        };
    }, [file, numQuestions]);
    
    const handleOptionSelect = (questionIndex: number, option: string) => {
        if (revealedAnswers[questionIndex]) return;
        setSelectedAnswers(prev => ({
            ...prev,
            [questionIndex]: option,
        }));
    };
    
    const toggleAnswer = (index: number) => {
        setRevealedAnswers(prev => ({ ...prev, [index]: !prev[index] }));
    };
    
    const handleClear = () => {
        setFile(null);
        setFileName('');
        setMcqs(null);
        setError(null);
        setSelectedAnswers({});
        setRevealedAnswers({});
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    return (
        <Card>
            <CardHeader>
                <h2 className="text-2xl font-bold text-brand-dark">صانع أسئلة الاختيار من متعدد (MCQ)</h2>
                <p className="text-brand-text-light mt-1">ارفع ملف PDF ودع الذكاء الاصطناعي يصنع لك أسئلة لمراجعتك.</p>
            </CardHeader>
            <CardContent>
                <div className="mb-6 p-4 border border-dashed border-gray-300 rounded-lg text-center">
                    <label htmlFor="pdf-upload" className="cursor-pointer">
                        <AcademicCapIcon className="h-12 w-12 mx-auto text-brand-secondary" />
                        <p className="mt-2 text-brand-primary font-semibold">
                            {fileName || 'اضغط هنا لاختيار ملف PDF'}
                        </p>
                        <p className="text-xs text-brand-text-light">يجب أن يكون الملف بصيغة PDF</p>
                    </label>
                    <input id="pdf-upload" type="file" accept="application/pdf" className="hidden" onChange={handleFileChange} ref={fileInputRef} />
                </div>
                
                <div className="mb-6 max-w-xs mx-auto">
                    <label htmlFor="num-questions" className="block text-sm font-medium text-brand-text-light mb-1 text-center">
                        عدد الأسئلة المطلوبة (1-20)
                    </label>
                    <input
                        id="num-questions"
                        type="number"
                        value={numQuestions}
                        onChange={(e) => setNumQuestions(Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 1)))}
                        min="1"
                        max="20"
                        className="w-full text-center px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-secondary"
                        aria-label="Number of questions to generate"
                    />
                </div>
                
                <div className="mb-6 flex flex-col sm:flex-row justify-center items-center gap-4">
                    <button
                        onClick={handleGenerate}
                        disabled={!file || loading}
                        className="bg-brand-primary text-white px-8 py-3 rounded-lg hover:bg-brand-secondary transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center w-full sm:w-auto"
                    >
                        {loading ? <><Spinner size="sm" /> <span className="mr-2">جاري الإنشاء...</span></> : 'إنشاء الأسئلة'}
                    </button>
                    {(file || mcqs) && (
                         <button
                            onClick={handleClear}
                            disabled={loading}
                            className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors disabled:bg-gray-400 flex items-center justify-center w-full sm:w-auto"
                            aria-label="Clear all and start over"
                        >
                            <TrashIcon className="h-5 w-5 ml-2" />
                            حذف والبدء من جديد
                        </button>
                    )}
                </div>

                {error && <p className="text-center text-red-600 bg-red-100 p-3 rounded-lg">{error}</p>}
                
                {mcqs && (
                    <div className="mt-8 space-y-6">
                        <h3 className="text-xl font-bold text-brand-dark border-b pb-2">الأسئلة التي تم إنشاؤها:</h3>
                        {mcqs.map((mcq, index) => (
                            <Card key={index} className="bg-gray-50">
                                <CardContent>
                                    <p className="font-bold text-lg text-brand-text mb-4">{index + 1}. {mcq.questionText}</p>
                                    <div className="space-y-2">
                                        {mcq.options.map((option, optIndex) => {
                                            const isRevealed = revealedAnswers[index];
                                            const isCorrect = option === mcq.correctAnswer;
                                            const isSelected = selectedAnswers[index] === option;
                                            const optionChar = String.fromCharCode(97 + optIndex);
                                            
                                            let optionClasses = "block w-full text-right p-3 border rounded-lg transition-colors text-black";
                                            
                                            if (isRevealed) {
                                                if (isCorrect) {
                                                    optionClasses += " bg-green-100 border-green-300 font-bold";
                                                } else if (isSelected) {
                                                    optionClasses += " bg-red-100 border-red-300 line-through";
                                                } else {
                                                    optionClasses += " bg-gray-100 border-gray-200 opacity-75";
                                                }
                                            } else {
                                                optionClasses += " cursor-pointer";
                                                if (isSelected) {
                                                    optionClasses += " bg-blue-100 border-brand-secondary ring-2 ring-brand-secondary";
                                                } else {
                                                    optionClasses += " bg-white border-gray-300 hover:bg-blue-50";
                                                }
                                            }
                                            
                                            return (
                                                <div role="button" tabIndex={0} key={optIndex} className={optionClasses} onClick={() => !isRevealed && handleOptionSelect(index, option)} onKeyDown={(e) => e.key === 'Enter' && !isRevealed && handleOptionSelect(index, option)}>
                                                    <span className="font-bold ml-2 capitalize">{optionChar})</span> {option}
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div className="mt-4 flex justify-between items-center">
                                        <button onClick={() => toggleAnswer(index)} className="text-sm font-semibold text-brand-secondary hover:underline">
                                            {revealedAnswers[index] ? 'إخفاء الإجابة' : 'إظهار الإجابة'}
                                        </button>
                                         {revealedAnswers[index] && selectedAnswers[index] && (
                                            <span className={`text-sm font-bold ${selectedAnswers[index] === mcq.correctAnswer ? 'text-green-600' : 'text-red-600'}`}>
                                                {selectedAnswers[index] === mcq.correctAnswer ? 'إجابتك صحيحة!' : 'إجابتك غير صحيحة.'}
                                            </span>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
