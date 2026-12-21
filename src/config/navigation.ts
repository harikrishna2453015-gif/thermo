import {
  Activity,
  BellRing,
  Droplets,
  Flame,
  History,
  LayoutDashboard,
  Settings,
  Sliders,
  ThermometerSnowflake,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { DomainCategory } from '../types/scada';

export interface NavItem {
  path: string;
  label: string;
  tag: string;
  subtitle: string;
  icon: LucideIcon;
  accent?: DomainCategory;
  group: 'Monitoring' | 'Subsystems' | 'Operations';
}

export const NAV_ITEMS: NavItem[] = [
  {
    path: '/',
    label: 'System Overview',
    tag: 'SYS-OVW',
    subtitle: 'Integrated AI Data Center Water & Waste Heat Recovery Supervisory View',
    icon: LayoutDashboard,
    group: 'Monitoring',
  },
  {
    path: '/live-monitoring',
    label: 'Live Monitoring',
    tag: 'TAG-MON',
    subtitle: 'Real-Time SCADA Telemetry Matrix, Pod Sensors & Waveform Inspector',
    icon: Activity,
    group: 'Monitoring',
  },
  {
    path: '/cooling-system',
    label: 'Cooling System',
    tag: 'DLC-CLG',
    subtitle: 'Direct-to-Chip Liquid Cooling, CDU Loops & Heat Rejection Towers',
    icon: ThermometerSnowflake,
    accent: 'thermal',
    group: 'Subsystems',
  },
  {
    path: '/water-recovery',
    label: 'Water Recovery',
    tag: 'WTR-REC',
    subtitle: 'Condensate Capture, RO/UF Blowdown Reclamation & WUE Balance',
    icon: Droplets,
    accent: 'water',
    group: 'Subsystems',
  },
  {
    path: '/energy-recovery',
    label: 'Energy Recovery',
    tag: 'ORC-HPR',
    subtitle: 'Waste Heat Capture, ORC Electric Generation & Heat Pump District Export',
    icon: Flame,
    accent: 'energy',
    group: 'Subsystems',
  },
  {
    path: '/power-consumption',
    label: 'Power Consumption',
    tag: 'PWR-EMS',
    subtitle: 'IT vs Facility Demand, PUE/ERE Performance & Auxiliary Load Breakdown',
    icon: Zap,
    accent: 'power',
    group: 'Subsystems',
  },
  {
    path: '/equipment-control',
    label: 'Equipment Control',
    tag: 'PLC-CTL',
    subtitle: 'Simulated SCADA Actuator Faceplates, PID Setpoints & Command Audit Log',
    icon: Sliders,
    group: 'Operations',
  },
  {
    path: '/historical-analytics',
    label: 'Historical Analytics',
    tag: 'HIS-ANA',
    subtitle: 'Multi-Day Performance Trends, Ambient Correlations & CSV Telemetry Export',
    icon: History,
    group: 'Operations',
  },
  {
    path: '/alerts-safety',
    label: 'Alerts and Safety',
    tag: 'ALM-SIS',
    subtitle: 'Active Alarms, Safety Instrumented Interlocks & Fault Injection Testing',
    icon: BellRing,
    group: 'Operations',
  },
  {
    path: '/settings',
    label: 'Settings',
    tag: 'SYS-CFG',
    subtitle: 'Simulation Polling, Engineering Units, Alarm Thresholds & POC Metadata',
    icon: Settings,
    group: 'Operations',
  },
];
