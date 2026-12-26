import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="notfound shell">
      <p className="display-hero">404</p>
      <h1 className="display-md">找不到这个页面</h1>
      <p>链接可能有误，或内容已被删除。</p>
      <Link to="/" className="btn btn--solid"><ArrowLeft />回到首页</Link>
    </div>
  );
}
