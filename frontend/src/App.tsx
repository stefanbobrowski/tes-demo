import { useState } from 'react';
import PropertyList from './components/PropertyList';
import LeaseList from './components/LeaseList';
import TenantList from './components/TenantList';
import './index.css';

type Tab = 'properties' | 'leases' | 'tenants';

const TABS: { id: Tab; label: string; endpoint: string }[] = [
  {
    id: 'properties',
    label: 'Properties',
    endpoint: 'GET /list?entity=Property',
  },
  { id: 'leases', label: 'Leases', endpoint: 'GET /list?entity=Lease' },
  { id: 'tenants', label: 'Tenants', endpoint: 'GET /list?entity=Tenant' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('properties');

  return (
    <div className='app'>
      <header className='app-header'>
        <div className='header-title'>
          <h1>TES Architecture Demo</h1>
          <p className='header-subtitle'>
            Task · Entity · SQL — 7 endpoints, forever frozen
          </p>
        </div>
        <div className='endpoint-legend'>
          <span className='legend-item write'>POST /task</span>
          <span className='legend-item write'>POST /entity</span>
          <span className='legend-item read'>
            GET /list /get /count /all /options
          </span>
        </div>
      </header>

      <nav className='tab-nav'>
        {TABS.map(({ id, label, endpoint }) => (
          <button
            key={id}
            className={`tab-btn ${tab === id ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
            <span className='tab-hint'>{endpoint}</span>
          </button>
        ))}
      </nav>

      <main className='app-main'>
        {tab === 'properties' && <PropertyList />}
        {tab === 'leases' && <LeaseList />}
        {tab === 'tenants' && <TenantList />}
      </main>

      <footer className='app-footer'>
        <p>
          All reads → <code>GET /list | /get | /count | /all | /options</code>
          &nbsp;&nbsp;|&nbsp;&nbsp; All writes →{' '}
          <code>POST /task | /entity</code>
        </p>
      </footer>
    </div>
  );
}
