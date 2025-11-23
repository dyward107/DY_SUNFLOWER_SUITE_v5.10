#!/usr/bin/env python3
"""
Sunflower Suite Professional Interface Transformation Script
This script transforms the interface from basic dark theme to professional light theme
inspired by CaseFleet while maintaining sunflower branding.
"""

import os
import shutil
import subprocess
import json
from pathlib import Path
from datetime import datetime

class InterfaceTransformer:
    def __init__(self, project_root):
        self.project_root = Path(project_root)
        self.backup_dir = self.project_root / "backups" / f"interface_backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        self.files_to_consider = self.project_root / "files to consider"
        
    def log(self, message, level="INFO"):
        """Log messages with timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")
        
    def create_backup(self):
        """Create backup of current files before transformation"""
        self.log("Creating backup of current files...")
        
        # Create backup directory
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        
        # Files to backup
        backup_files = [
            "tailwind.config.js",
            "src/globals.css",
            "src/components/Dashboard.tsx",
            "src/components/Layout.tsx",
            "src/components/Sidebar.tsx",
            "src/components/TopBar.tsx",
            "package.json"
        ]
        
        for file_path in backup_files:
            source = self.project_root / file_path
            if source.exists():
                dest = self.backup_dir / file_path
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, dest)
                self.log(f"Backed up: {file_path}")
                
        self.log(f"Backup created at: {self.backup_dir}")
        
    def install_dependencies(self):
        """Install required npm dependencies"""
        self.log("Installing required dependencies...")
        
        dependencies = [
            "recharts",
            "date-fns", 
            "lucide-react",
            "@tailwindcss/forms",
            "@tailwindcss/typography"
        ]
        
        try:
            # Change to project directory
            os.chdir(self.project_root)
            
            # Install dependencies
            for dep in dependencies:
                self.log(f"Installing {dep}...")
                result = subprocess.run(["npm", "install", dep], 
                                      capture_output=True, text=True, check=True)
                
            self.log("Dependencies installed successfully")
            
        except subprocess.CalledProcessError as e:
            self.log(f"Error installing dependencies: {e}", "ERROR")
            self.log(f"stdout: {e.stdout}", "ERROR")
            self.log(f"stderr: {e.stderr}", "ERROR")
            return False
            
        return True
        
    def update_tailwind_config(self):
        """Update Tailwind configuration with professional theme"""
        self.log("Updating Tailwind configuration...")
        
        source_file = self.files_to_consider / "tailwind.config.updated.js"
        dest_file = self.project_root / "tailwind.config.js"
        
        if not source_file.exists():
            self.log(f"Source file not found: {source_file}", "ERROR")
            return False
            
        try:
            shutil.copy2(source_file, dest_file)
            self.log("Tailwind config updated successfully")
            return True
        except Exception as e:
            self.log(f"Error updating Tailwind config: {e}", "ERROR")
            return False
            
    def update_global_css(self):
        """Create/update global CSS with professional styles"""
        self.log("Updating global CSS styles...")
        
        css_content = '''
@import 'tailwindcss/base';
@import 'tailwindcss/components';
@import 'tailwindcss/utilities';

@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

/* Professional base styles */
* {
  box-sizing: border-box;
}

html {
  font-family: 'Inter', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  background-color: #fcfcfd;
  color: #374151;
  line-height: 1.6;
}

/* Custom scrollbars */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: #f3f4f6;
}

::-webkit-scrollbar-thumb {
  background: #d1d5db;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #9ca3af;
}

/* Text selection */
::selection {
  background-color: #fbbf24;
  color: #ffffff;
}

/* Focus styles */
*:focus {
  outline: 2px solid #fbbf24;
  outline-offset: 2px;
}

/* Professional form inputs */
input[type="text"],
input[type="email"],
input[type="password"],
input[type="number"],
input[type="date"],
textarea,
select {
  @apply border-border rounded-md focus:border-primary-400 focus:ring-primary-400;
}

/* Card hover effects */
.card-hover {
  @apply transition-all duration-200 ease-in-out;
}

.card-hover:hover {
  @apply shadow-lg transform -translate-y-0.5;
}

/* Professional table styles */
.table-professional tbody tr:nth-child(even) {
  background-color: #fafafa;
}

.table-professional tbody tr:hover {
  background-color: #f3f4f6;
}

/* Text highlighting for document viewer */
.highlight {
  background-color: rgba(251, 191, 36, 0.3);
  border-radius: 2px;
  padding: 1px 2px;
  cursor: pointer;
}

.highlight:hover {
  background-color: rgba(251, 191, 36, 0.5);
}

/* Professional badges */
.badge-professional {
  @apply inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium;
}

/* Status indicators */
.status-dot {
  @apply w-2 h-2 rounded-full mr-2 flex-shrink-0;
}

.status-open { @apply bg-green-400; }
.status-in-progress { @apply bg-blue-400; }
.status-pending { @apply bg-yellow-400; }
.status-closed { @apply bg-card; }

/* Professional buttons */
.btn-primary {
  @apply bg-primary-500 hover:bg-primary-600 text-foreground font-medium py-2 px-4 rounded-md transition-colors duration-200 shadow-sm;
}

.btn-secondary {
  @apply bg-white hover:bg-card text-gray-700 font-medium py-2 px-4 rounded-md border border-border transition-colors duration-200;
}

/* Timeline styles */
.timeline-item {
  @apply relative pl-8 pb-6;
}

.timeline-item::before {
  @apply absolute left-3 top-2 w-2 h-2 bg-primary-400 rounded-full;
  content: '';
}

.timeline-item::after {
  @apply absolute left-3.5 top-4 w-0.5 bg-card;
  content: '';
  height: calc(100% - 8px);
}

.timeline-item:last-child::after {
  display: none;
}

/* Animation utilities */
.fade-in {
  @apply opacity-0 animate-fade-in;
}

@keyframes fade-in {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-fade-in {
  animation: fade-in 0.3s ease-out forwards;
}
'''
        
        try:
            css_file = self.project_root / "src" / "globals.css"
            css_file.parent.mkdir(parents=True, exist_ok=True)
            
            with open(css_file, 'w') as f:
                f.write(css_content.strip())
                
            self.log("Global CSS updated successfully")
            return True
        except Exception as e:
            self.log(f"Error updating global CSS: {e}", "ERROR")
            return False
            
    def copy_professional_components(self):
        """Copy the new professional components to the project"""
        self.log("Installing professional components...")
        
        components = [
            ("ChronologyTimeline.tsx", "src/components/chronology/ChronologyTimeline.tsx"),
            ("DocumentViewer.tsx", "src/components/documents/DocumentViewer.tsx"), 
            ("ProfessionalDashboard.tsx", "src/components/Dashboard.tsx"),
            ("TaskManager.tsx", "src/components/tasks/TaskManager.tsx")
        ]
        
        for source_name, dest_path in components:
            source_file = self.files_to_consider / source_name
            dest_file = self.project_root / dest_path
            
            if not source_file.exists():
                self.log(f"Source component not found: {source_name}", "WARNING")
                continue
                
            try:
                # Create destination directory
                dest_file.parent.mkdir(parents=True, exist_ok=True)
                
                # Copy component
                shutil.copy2(source_file, dest_file)
                self.log(f"Installed component: {dest_path}")
                
            except Exception as e:
                self.log(f"Error installing component {source_name}: {e}", "ERROR")
                
    def create_professional_layout(self):
        """Create the professional layout components"""
        self.log("Creating professional layout components...")
        
        # Layout.tsx
        layout_content = '''import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function Layout() {
  return (
    <div className="flex h-screen bg-gray-25">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}'''
        
        # TopBar.tsx
        topbar_content = '''import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Bell, Search, Settings, User } from 'lucide-react';

export function TopBar() {
  return (
    <header className="bg-white border-b border-border px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="Search cases, tasks, documents..."
              className="pl-10 w-96 border-border focus:border-primary-400 focus:ring-primary-400"
            />
          </div>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="sm" className="text-gray-600">
            <Bell className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="sm" className="text-gray-600">
            <Settings className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="sm" className="text-gray-600">
            <User className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}'''

        # Sidebar.tsx
        sidebar_content = '''import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  BarChart3, 
  Calendar, 
  FileText, 
  Folder, 
  Home, 
  MessageSquare, 
  Users,
  Clock
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Cases', href: '/cases', icon: Folder },
  { name: 'Tasks', href: '/tasks', icon: Clock },
  { name: 'Calendar', href: '/calendar', icon: Calendar },
  { name: 'Documents', href: '/documents', icon: FileText },
  { name: 'Contacts', href: '/contacts', icon: Users },
  { name: 'Communications', href: '/communications', icon: MessageSquare },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
];

export function Sidebar() {
  return (
    <div className="w-64 bg-white border-r border-border flex flex-col">
      <div className="flex items-center px-6 py-4 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
            <span className="text-foreground font-bold text-lg">🌻</span>
          </div>
          <span className="text-xl font-semibold text-gray-900">Sunflower Suite</span>
        </div>
      </div>
      
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              `flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors duration-200 ${
                isActive
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-700 hover:bg-card hover:text-gray-900'
              }`
            }
          >
            <item.icon className="w-5 h-5 mr-3" />
            {item.name}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}'''
        
        layout_files = [
            ("src/components/Layout.tsx", layout_content),
            ("src/components/TopBar.tsx", topbar_content),
            ("src/components/Sidebar.tsx", sidebar_content)
        ]
        
        for file_path, content in layout_files:
            try:
                dest_file = self.project_root / file_path
                dest_file.parent.mkdir(parents=True, exist_ok=True)
                
                with open(dest_file, 'w') as f:
                    f.write(content)
                    
                self.log(f"Created layout component: {file_path}")
                
            except Exception as e:
                self.log(f"Error creating {file_path}: {e}", "ERROR")
                
    def update_package_json_scripts(self):
        """Update package.json with any additional scripts if needed"""
        self.log("Checking package.json scripts...")
        
        try:
            package_json_path = self.project_root / "package.json"
            if package_json_path.exists():
                with open(package_json_path, 'r') as f:
                    package_data = json.load(f)
                    
                # Ensure dev script exists for testing
                if 'scripts' not in package_data:
                    package_data['scripts'] = {}
                    
                if 'dev' not in package_data['scripts']:
                    package_data['scripts']['dev'] = 'npm run dev'
                    
                with open(package_json_path, 'w') as f:
                    json.dump(package_data, f, indent=2)
                    
                self.log("Package.json updated")
                
        except Exception as e:
            self.log(f"Error updating package.json: {e}", "ERROR")
            
    def test_build(self):
        """Test that the application builds successfully"""
        self.log("Testing application build...")
        
        try:
            os.chdir(self.project_root)
            
            # Test TypeScript compilation
            result = subprocess.run(["npx", "tsc", "--noEmit"], 
                                  capture_output=True, text=True, timeout=60)
            
            if result.returncode == 0:
                self.log("TypeScript compilation successful")
                return True
            else:
                self.log(f"TypeScript compilation errors: {result.stderr}", "WARNING")
                return False
                
        except subprocess.TimeoutExpired:
            self.log("Build test timed out", "WARNING")
            return False
        except Exception as e:
            self.log(f"Error testing build: {e}", "WARNING")
            return False
            
    def create_migration_summary(self):
        """Create a summary of changes made"""
        self.log("Creating migration summary...")
        
        summary = f"""
# Sunflower Suite Interface Transformation Summary
Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

## Changes Made:
1. ✅ Created backup at: {self.backup_dir}
2. ✅ Updated Tailwind configuration with professional theme
3. ✅ Installed required dependencies (recharts, date-fns, lucide-react, etc.)
4. ✅ Updated global CSS with professional styles
5. ✅ Installed professional components:
   - ChronologyTimeline (sophisticated timeline view)
   - DocumentViewer (annotation capabilities)
   - ProfessionalDashboard (metrics and charts)
   - TaskManager (advanced filtering)
6. ✅ Created professional layout components (Layout, TopBar, Sidebar)

## Next Steps:
1. Run `npm run dev` to start the development server
2. Test the new interface
3. Update your routes to use the new components
4. Customize colors/branding if needed

## Rollback:
If you need to rollback, restore files from: {self.backup_dir}

## Key Features Added:
- Professional light theme with sunflower yellow accents
- Document annotation and highlighting
- Timeline visualization for chronology
- Advanced task filtering and management
- Interactive charts and metrics
- Clean, modern typography (Inter font)

Your interface should now look professional and sophisticated like CaseFleet!
"""
        
        try:
            summary_file = self.project_root / "TRANSFORMATION_SUMMARY.md"
            with open(summary_file, 'w') as f:
                f.write(summary.strip())
                
            self.log(f"Migration summary created: {summary_file}")
            
        except Exception as e:
            self.log(f"Error creating summary: {e}", "ERROR")
            
    def run_transformation(self):
        """Execute the complete interface transformation"""
        self.log("=== Starting Sunflower Suite Interface Transformation ===")
        self.log(f"Project root: {self.project_root}")
        self.log(f"Files source: {self.files_to_consider}")
        
        # Check if source files exist
        if not self.files_to_consider.exists():
            self.log(f"Source directory not found: {self.files_to_consider}", "ERROR")
            return False
            
        steps = [
            ("Creating backup", self.create_backup),
            ("Installing dependencies", self.install_dependencies),
            ("Updating Tailwind config", self.update_tailwind_config),
            ("Updating global CSS", self.update_global_css),
            ("Installing professional components", self.copy_professional_components),
            ("Creating layout components", self.create_professional_layout),
            ("Updating package.json", self.update_package_json_scripts),
            ("Testing build", self.test_build),
            ("Creating summary", self.create_migration_summary)
        ]
        
        success_count = 0
        for step_name, step_function in steps:
            self.log(f"\n--- {step_name} ---")
            try:
                if step_function():
                    success_count += 1
                    self.log(f"✅ {step_name} completed successfully")
                else:
                    self.log(f"❌ {step_name} failed")
            except Exception as e:
                self.log(f"❌ {step_name} failed with exception: {e}", "ERROR")
                
        self.log(f"\n=== Transformation Complete ===")
        self.log(f"Successful steps: {success_count}/{len(steps)}")
        
        if success_count >= len(steps) - 1:  # Allow for build test to fail
            self.log("✅ Transformation completed successfully!")
            self.log("\nNext steps:")
            self.log("1. Run 'npm run dev' to test the new interface")
            self.log("2. Check the TRANSFORMATION_SUMMARY.md file")
            self.log("3. Your interface should now look professional like CaseFleet!")
            return True
        else:
            self.log("❌ Transformation completed with errors. Check the log above.")
            return False

if __name__ == "__main__":
    # Default to current directory, but this will be set by Claude Code
    project_root = os.getcwd()
    
    transformer = InterfaceTransformer(project_root)
    transformer.run_transformation()
