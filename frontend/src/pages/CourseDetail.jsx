import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Video, ArrowLeft, ShoppingBag } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
export default function CourseDetail() {
  const { slug } = useParams(); const [course, setCourse] = useState(null); const [error, setError] = useState(''); const [owned, setOwned] = useState(false); const [enrollment, setEnrollment] = useState(null); const [savingLesson, setSavingLesson] = useState('');
  const { user } = useAuth(); const { add, items } = useCart(); const nav = useNavigate();
  useEffect(() => { api.get(`/courses/${slug}`).then(r => setCourse(r.data)).catch(() => setError('Course not found.')); }, [slug]);
  useEffect(() => { if (user && course) api.get('/courses/me/enrolled').then(({ data }) => { const found = data.find(x => String(x.courseId?._id || x.courseId) === String(course._id)); setEnrollment(found || null); setOwned(!!found); }).catch(() => {}); else { setEnrollment(null); setOwned(false); } }, [user?.id, course?._id]);
  const completeLesson = async lessonId => {
    setSavingLesson(lessonId); setError('');
    try { const { data } = await api.post(`/progress/${course._id}/lessons/${lessonId}/complete`); setEnrollment(current => current ? { ...current, ...data, completedLessonIds: data.completedLessonIds } : current); }
    catch (e) { setError(e.response?.data?.message || 'Could not save lesson progress.'); }
    finally { setSavingLesson(''); }
  };
  const completedLessonIds = new Set((enrollment?.completedLessonIds || []).map(String));
  const inCart = course && items.some(item => String(item._id) === String(course._id));
  if (error && !course) return <main className="page-shell"><div className="notice error">{error}</div><Link to="/courses">Back to courses</Link></main>;
  if (!course) return <main className="page-shell">Loading course...</main>;
  return <main className="page-shell detail-page"><Link className="back-link" to="/courses"><ArrowLeft size={16}/> All courses</Link><div className="detail-layout"><div><div className="eyebrow">CODE SCHOOL COURSE</div><h1>{course.title}</h1><p className="detail-description">{course.description}</p><div className="detail-meta"><span><Video/> {course.classType}</span><span><Clock/> {course.schedule || 'Flexible schedule'}</span><span>{course.language}</span></div><h2>What you'll learn</h2><ul className="feature-checks">{(course.features || []).map((f, i) => <li key={i}><CheckCircle2/>{f}</li>)}</ul><h2>Course curriculum</h2>{owned && <div className="notice">Your progress: {enrollment?.progress || 0}% · {(enrollment?.completedLessonIds || []).length} lessons completed</div>}{course.modules?.length ? course.modules.map((m, i) => <div className="module" key={m._id || i}><b>{i + 1}. {m.title}</b>{m.lessons?.map((l, j) => { const done = completedLessonIds.has(String(l._id)); return <div className="lesson-row" key={l._id || j}><p>{l.title} <small>{l.durationMinutes ? `${l.durationMinutes} min` : ''}</small></p>{owned && <button className={done ? 'btn btn-ghost' : 'btn btn-primary'} disabled={done || savingLesson === String(l._id)} onClick={() => completeLesson(String(l._id))}>{done ? 'Completed' : savingLesson === String(l._id) ? 'Saving…' : 'Mark complete'}</button>}</div>; })}</div>) : <div className="module">Course modules will be available after enrollment.</div>}</div><aside className="enroll-card"><img src={course.image || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=900'} alt="Course"/><div className="enroll-content"><span className="pill">{course.badge || 'Featured course'}</span><h2>₹{Number(course.price).toLocaleString('en-IN')}</h2><p>One-time course enrollment</p>{owned ? <button className="btn btn-primary" disabled>Already enrolled</button> : <button className="btn btn-primary" onClick={() => { add(course); nav('/cart'); }}><ShoppingBag size={17}/>{inCart ? 'View in cart' : 'Add to cart'}</button>}<small>Guest cart is saved and checked against owned courses after login.</small>{error && <div className="notice error">{error}</div>}</div></aside></div></main>;
}
