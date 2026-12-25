import type { Course } from '../types';
import { ProgressBar } from './ProgressBar';

interface CourseCardProps {
  course: Course;
  progressPercent?: number;
  enrolled?: boolean;
  onOpen: (course: Course) => void;
  onEnrol?: (course: Course) => void;
}

export function CourseCard({ course, progressPercent, enrolled, onOpen, onEnrol }: CourseCardProps) {
  return (
    <article className="course-card">
      <p className="course-meta">
        {course.category} · {course.level} · {course.estimatedHours} hours
      </p>
      <h3>{course.title}</h3>
      <p>{course.description}</p>
      {progressPercent !== undefined ? (
        <ProgressBar percent={progressPercent} label="Your progress" />
      ) : null}
      <div className="course-actions">
        <button type="button" onClick={() => onOpen(course)}>
          {enrolled ? 'Continue learning' : 'View course'}
        </button>
        {!enrolled && onEnrol ? (
          <button type="button" className="secondary" onClick={() => onEnrol(course)}>
            Enrol now
          </button>
        ) : null}
      </div>
    </article>
  );
}
