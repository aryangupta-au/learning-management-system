import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { Course } from '../types';
import { CourseCard } from '../components/CourseCard';

interface CourseCatalogProps {
  onOpenCourse: (course: Course) => void;
}

export function CourseCatalog({ onOpenCourse }: CourseCatalogProps) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api
      .listCourses(search, category)
      .then((result) => {
        if (!cancelled) setCourses(result.data);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load courses.');
      });
    return () => {
      cancelled = true;
    };
  }, [search, category]);

  async function handleEnrol(course: Course) {
    setMessage('');
    setError('');
    try {
      await api.enrol(course.id);
      setMessage(`You are now enrolled in ${course.title}.`);
    } catch (enrolError) {
      setError(enrolError instanceof ApiError ? enrolError.message : 'Enrolment failed.');
    }
  }

  return (
    <main className="page">
      <h1>Course catalogue</h1>
      <div className="filters">
        <label>
          Search courses
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="e.g. cybersecurity"
          />
        </label>
        <label>
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            <option value="Cybersecurity">Cybersecurity</option>
            <option value="Networking">Networking</option>
            <option value="IT Support">IT Support</option>
          </select>
        </label>
      </div>
      {message ? <p role="status" className="success">{message}</p> : null}
      {error ? <p role="alert" className="error">{error}</p> : null}
      <div className="course-grid">
        {courses.map((course) => (
          <CourseCard key={course.id} course={course} onOpen={onOpenCourse} onEnrol={handleEnrol} />
        ))}
      </div>
      {courses.length === 0 ? <p>No published courses match your filters.</p> : null}
    </main>
  );
}
