import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Quiz, QuizAttempt } from '../types';

interface QuizPageProps {
  quizId: string;
  onBack: () => void;
}

export function QuizPage({ quizId, onBack }: QuizPageProps) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getQuiz(quizId)
      .then((result) => {
        setQuiz(result);
        setAnswers(result.questions.map(() => null));
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Could not load this quiz.');
      });
  }, [quizId]);

  async function handleSubmit() {
    setError('');
    try {
      setAttempt(await api.submitQuiz(quizId, answers));
    } catch (submitError) {
      setError(submitError instanceof ApiError ? submitError.message : 'Submission failed.');
    }
  }

  if (!quiz) {
    return (
      <main className="page">
        <button type="button" onClick={onBack}>Back</button>
        {error ? <p role="alert" className="error">{error}</p> : <p>Loading quiz…</p>}
      </main>
    );
  }

  return (
    <main className="page">
      <button type="button" onClick={onBack}>Back</button>
      <h1>{quiz.title}</h1>
      <p>
        Pass mark: {quiz.passMarkPercent}% · Maximum attempts: {quiz.maxAttempts}
      </p>
      {quiz.questions.map((question, questionIndex) => (
        <fieldset key={question.id} className="quiz-question">
          <legend>
            {questionIndex + 1}. {question.prompt} ({question.points} point
            {question.points === 1 ? '' : 's'})
          </legend>
          {question.options.map((option, optionIndex) => (
            <label key={option} className="quiz-option">
              <input
                type="radio"
                name={question.id}
                checked={answers[questionIndex] === optionIndex}
                onChange={() => {
                  const next = [...answers];
                  next[questionIndex] = optionIndex;
                  setAnswers(next);
                }}
              />
              {option}
            </label>
          ))}
        </fieldset>
      ))}
      {error ? <p role="alert" className="error">{error}</p> : null}
      <button type="button" onClick={() => void handleSubmit()}>
        Submit answers
      </button>
      {attempt ? (
        <p role="status" className={attempt.passed ? 'success' : 'error'}>
          You scored {attempt.score}/{attempt.maxScore} ({attempt.percent}%) —{' '}
          {attempt.passed ? 'passed. Well done.' : 'not passed yet. Review the lessons and try again.'}
        </p>
      ) : null}
    </main>
  );
}
