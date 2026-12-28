import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Printer } from 'lucide-react';
import api from '../api';
export default function Certificate() {
  const { courseId } = useParams(); const [certificate, setCertificate] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get(`/courses/me/certificate/${courseId}`).then(r => setCertificate(r.data)).catch(e => setError(e.response?.data?.message || 'Certificate unavailable.')); }, [courseId]);
  if (error) return <main className="page-shell"><div className="notice error">{error}</div><Link to="/dashboard">Back to dashboard</Link></main>;
  if (!certificate) return <main className="page-shell">Preparing certificate…</main>;
  return <main className="page-shell certificate-page"><div className="certificate-actions"><Link to="/dashboard">← Dashboard</Link><button className="btn btn-primary" onClick={() => window.print()}><Printer size={17}/> Print / Save PDF</button></div><section className="certificate-sheet"><div className="certificate-mark"><Award size={42}/></div><div className="eyebrow">CODESCHOOL · CERTIFICATE OF COMPLETION</div><h1>Certificate<br/><em>of Achievement</em></h1><p className="certificate-intro">This certificate is proudly presented to</p><h2>{certificate.studentName}</h2><p>for successfully completing the course</p><h3>{certificate.courseTitle}</h3><div className="certificate-footer"><span>Certificate ID<br/><b>{certificate.certificateId}</b></span><span>CodeSchool<br/><b>{new Date(certificate.completedAt).toLocaleDateString()}</b></span></div></section></main>;
}
