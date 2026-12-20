import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useI18n } from '../hooks/useI18n';

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Logo />
          <p>{t('footer.tagline')}</p>
        </div>
        <div className="footer-links">
          <h4>{t('footer.platform')}</h4>
          <Link to="/issues">{t('nav.browse')}</Link>
          <Link to="/map">{t('nav.map')}</Link>
          <Link to="/report">{t('nav.report')}</Link>
        </div>
        <div className="footer-links">
          <h4>{t('footer.account')}</h4>
          <Link to="/login">{t('nav.login')}</Link>
          <Link to="/register">{t('footer.createAccount')}</Link>
          <Link to="/dashboard">{t('nav.dashboard')}</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>{t('footer.rights', { year: new Date().getFullYear() })}</span>
        <span>{t('footer.osm')}</span>
      </div>
    </footer>
  );
}
