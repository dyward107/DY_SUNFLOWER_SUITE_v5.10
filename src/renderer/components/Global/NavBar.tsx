import React from 'react';
import { 
  HomeIcon, 
  FolderIcon, 
  CheckSquareIcon, 
  CalendarIcon, 
  MessageCircleIcon,
  BarChart3Icon,
  SettingsIcon
} from 'lucide-react';

interface NavBarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  userName?: string;
  userRole?: string;
}

const navigationItems = [
  { 
    id: 'dashboard', 
    label: 'Dashboard', 
    icon: HomeIcon, 
    badge: null
  },
  { 
    id: 'cases', 
    label: 'Cases', 
    icon: FolderIcon, 
    badge: null
  },
  { 
    id: 'tasks', 
    label: 'Tasks', 
    icon: CheckSquareIcon, 
    badge: 3
  },
  { 
    id: 'calendar', 
    label: 'Calendar', 
    icon: CalendarIcon, 
    badge: null
  },
  { 
    id: 'communications', 
    label: 'Communications', 
    icon: MessageCircleIcon, 
    badge: null
  },
  { 
    id: 'analytics', 
    label: 'Analytics', 
    icon: BarChart3Icon, 
    badge: null
  },
];

const secondaryItems = [
  { 
    id: 'settings', 
    label: 'Settings', 
    icon: SettingsIcon, 
    badge: null
  },
];

const NavBar: React.FC<NavBarProps> = ({ 
  currentPage, 
  onNavigate, 
  userName = "Attorney", 
  userRole = "Defense Counsel" 
}) => {
  const handleItemClick = (viewId: string) => {
    onNavigate(viewId);
  };

  return (
    <div className="sidebar h-screen flex flex-col shadow-lg w-64">
      {/* Sophisticated Header */}
      <div className="px-6 py-6 border-b border-divider">
        <div className="flex items-center gap-3">
          {/* Sunflower Icon */}
          <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
            <svg 
              width="36" 
              height="36" 
              viewBox="0 0 36 36" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Outer petals */}
              <ellipse cx="18" cy="6" rx="3.5" ry="6" fill="#F4C867" />
              <ellipse cx="30" cy="18" rx="3.5" ry="6" fill="#F4C867" transform="rotate(90 30 18)" />
              <ellipse cx="18" cy="30" rx="3.5" ry="6" fill="#F4C867" />
              <ellipse cx="6" cy="18" rx="3.5" ry="6" fill="#F4C867" transform="rotate(90 6 18)" />
              <ellipse cx="25.46" cy="9.46" rx="3.5" ry="6" fill="#F4C867" transform="rotate(45 25.46 9.46)" />
              <ellipse cx="25.46" cy="26.54" rx="3.5" ry="6" fill="#F4C867" transform="rotate(135 25.46 26.54)" />
              <ellipse cx="10.54" cy="26.54" rx="3.5" ry="6" fill="#F4C867" transform="rotate(225 10.54 26.54)" />
              <ellipse cx="10.54" cy="9.46" rx="3.5" ry="6" fill="#F4C867" transform="rotate(315 10.54 9.46)" />
              {/* Inner petals */}
              <ellipse cx="18" cy="9" rx="2" ry="4" fill="#FDE68A" />
              <ellipse cx="27" cy="18" rx="2" ry="4" fill="#FDE68A" transform="rotate(90 27 18)" />
              <ellipse cx="18" cy="27" rx="2" ry="4" fill="#FDE68A" />
              <ellipse cx="9" cy="18" rx="2" ry="4" fill="#FDE68A" transform="rotate(90 9 18)" />
              {/* Center */}
              <circle cx="18" cy="18" r="7" fill="#E3A008" />
              <circle cx="18" cy="18" r="4" fill="#B57F00" />
            </svg>
          </div>
          <div>
            <h1 className="text-brown-text font-semibold text-lg">
              Dy's Sunflower Suite
            </h1>
            <p className="text-brown-muted text-sm">Case Management</p>
          </div>
        </div>
      </div>

      {/* Professional User Info */}
      <div className="px-6 py-4 border-b border-divider">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-sunflower-gold rounded-full flex items-center justify-center text-white font-semibold text-sm">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="text-brown-text font-medium text-sm">{userName}</div>
            <div className="text-brown-muted text-xs">{userRole}</div>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-md text-left transition-all duration-200 group
                ${isActive 
                  ? 'bg-sidebar-active text-brown-text shadow-sm font-medium' 
                  : 'text-brown-muted hover:bg-sidebar-hover hover:text-brown-text'
                }
              `}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-brown-text' : 'text-brown-muted group-hover:text-brown-text'}`} />
              <span className="font-medium text-sm">{item.label}</span>
              
              {item.badge && (
                <div className={`
                  ml-auto px-2 py-0.5 rounded-full text-xs font-semibold min-w-5 text-center
                  ${isActive 
                    ? 'bg-sunflower-gold text-white' 
                    : 'bg-sidebar-hover text-brown-text'
                  }
                `}>
                  {item.badge}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Secondary Navigation */}
      <div className="px-4 py-4 border-t border-divider">
        {secondaryItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-md text-left transition-all duration-200 group
                ${isActive 
                  ? 'bg-sidebar-active text-brown-text shadow-sm font-medium' 
                  : 'text-brown-muted hover:bg-sidebar-hover hover:text-brown-text'
                }
              `}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-brown-text' : 'text-brown-muted group-hover:text-brown-text'}`} />
              <span className="font-medium text-sm">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Professional Footer */}
      <div className="px-6 py-4 border-t border-divider">
        <div className="text-brown-caption text-xs">
          <div>Version 5.10</div>
          <div>© 2025 Sunflower Suite</div>
        </div>
      </div>
    </div>
  );
}

export default NavBar;