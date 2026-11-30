import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="not-found-page">
      <div className="container">
        <div className="not-found-content">
          <div className="not-found-code">404</div>
          <h1>Page Not Found</h1>
          <p className="not-found-message">
            The Page You Are Looking For Does Not Exist or Has Been Moved.
          </p>
          <div className="not-found-actions">
            <Link to="/explore" className="btn btn-primary">Explore Courts</Link>
            <Link to="/" className="btn btn-outline">Go Home</Link>
          </div>
          <div className="not-found-suggestions">
            <p>Or Try One of These:</p>
            <ul className="not-found-links">
              <li><Link to="/sport/tennis">Tennis Courts</Link></li>
              <li><Link to="/sport/basketball">Basketball Courts</Link></li>
              <li><Link to="/sport/padel">Padel Courts</Link></li>
              <li><Link to="/sport/pickleball">Pickleball Courts</Link></li>
              <li><Link to="/login">Log In</Link></li>
              <li><Link to="/register">Sign Up</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
