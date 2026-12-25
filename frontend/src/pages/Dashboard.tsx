import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Certificate, Course, Enrolment, LmsNotification } from '../types';
import { CourseCard } from '../components/CourseCard';

interface DashboardProps {
  onOpenCourse: (course: Course) => void;
}

export function Dashboard({ onOpenCourse }: DashboardProps) {
  const [enrolments, setEnrolments] = useState<Enrolment[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [notifications, setNotifications] = useState<LmsNotification[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [enrolmentList, certificateList, notificationResult] = await Promise.all([
          api.myEnrolments(),
          api.myCertificates(),
          api.myNotifications(),
        ]);
        if (cancelled) return;
        setEnrolments(enrolmentList.filter((item) => item.status === 'active'));
        setCertificates(certificateList);
        setNotifications(notificationResult.notifications.slice(0, 5));
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load your dashboard.');
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="page">
      <h1>Your learning dashboard</h1>
      {error ? <p role="alert" className="error">{error}</p> : null}

      <section aria-labelledby="my-courses">
        <h2 id="my-courses">My courses</h2>
        {enrolments.length === 0 ? <p>You are not enrolled in any courses yet. Browse the catalogue to begin.</p> : null}
        <div className="course-grid">
          {enrolments.map((enrolment) =>
            enrolment.course ? (
              <CourseCard
                key={enrolment.id}
                course={enrolment.course}
                enrolled
                onOpen={onOpenCourse}
              />
            ) : null
          )}
        </div>
      </section>

      <section aria-labelledby="my-certificates">
        <h2 id="my-certificates">Certificates</h2>
        {certificates.length === 0 ? (
          <p>Complete every lesson and pass the course quiz to earn a certificate.</p>
        ) : (
          <ul>
            {certificates.map((certificate) => (
              <li key={certificate.id}>
                {certificate.courseTitle} — verification code {certificate.verificationCode}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="my-notifications">
        <h2 id="my-notifications">Recent notifications</h2>
        {notifications.length === 0 ? <p>No notifications yet.</p> : null}
        <ul>
          {notifications.map((notification) => (
            <li key={notification.id}>
              <strong>{notification.title}:</strong> {notification.message}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
