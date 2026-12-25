import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { CourseProgress, CourseStructure } from '../types';
import { ProgressBar } from '../components/ProgressBar';

interface CourseDetailProps {
  courseId: string;
  onBack: () => void;
}

export function CourseDetail({ courseId, onBack }: CourseDetailProps) {
  const [structure, setStructure] = useState<CourseStructure | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [structureResult, progressResult] = await Promise.all([
      api.getCourseStructure(courseId),
      api.courseProgress(courseId).catch(() => null),
    ]);
    setStructure(structureResult);
    setProgress(progressResult);
  }, [courseId]);

  useEffect(() => {
    load().catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : 'Could not load this course.');
    });
  }, [load]);

  async function handleComplete(lessonId: string) {
    setError('');
    try {
      const result = await api.completeLesson(lessonId);
      setProgress(result.summary);
      setMessage('Lesson marked complete.');
    } catch (completeError) {
      setError(completeError instanceof ApiError ? completeError.message : 'Could not save progress.');
    }
  }

  async function handleCertificate() {
    setError('');
    try {
      const certificate = await api.issueCertificate(courseId);
      setMessage(`Certificate issued. Verification code: ${certificate.verificationCode}`);
    } catch (certificateError) {
      setError(
        certificateError instanceof ApiError
          ? certificateError.message
          : 'Certificate is not available yet.'
      );
    }
  }

  if (!structure) {
    return (
      <main className="page">
        <button type="button" onClick={onBack}>Back</button>
        {error ? <p role="alert" className="error">{error}</p> : <p>Loading course…</p>}
      </main>
    );
  }

  const { course, modules, totalLessons, totalDurationMinutes } = structure;

  return (
    <main className="page">
      <button type="button" onClick={onBack}>Back to catalogue</button>
      <h1>{course.title}</h1>
      <p className="course-meta">
        {course.category} · {course.level} · {totalLessons} lessons · {totalDurationMinutes} minutes
      </p>
      <p>{course.description}</p>
      {progress ? <ProgressBar percent={progress.percent} label="Your progress" /> : null}
      {message ? <p role="status" className="success">{message}</p> : null}
      {error ? <p role="alert" className="error">{error}</p> : null}

      {modules.map((moduleRecord) => (
        <section key={moduleRecord.id} aria-labelledby={`module-${moduleRecord.id}`}>
          <h2 id={`module-${moduleRecord.id}`}>{moduleRecord.title}</h2>
          <ol className="lesson-list">
            {moduleRecord.lessons.map((lesson) => (
              <li key={lesson.id}>
                <div>
                  <strong>{lesson.title}</strong>
                  <span> · {lesson.durationMinutes} min{lesson.isPreview ? ' · free preview' : ''}</span>
                  <p>{lesson.content}</p>
                </div>
                <button type="button" onClick={() => void handleComplete(lesson.id)}>
                  Mark complete
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}

      <button type="button" onClick={() => void handleCertificate()}>
        Claim certificate
      </button>
    </main>
  );
}
