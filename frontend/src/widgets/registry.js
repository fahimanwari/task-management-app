import ProjectListWidget from './ProjectListWidget';
import MyTasksWidget from './MyTasksWidget';
import SummaryCardsWidget from './SummaryCardsWidget';
import ActivityWidget from './ActivityWidget';
import NotificationsWidget from './NotificationsWidget';
import ShortcutsWidget from './ShortcutsWidget';
import WelcomeWidget from './WelcomeWidget';

export const widgetRegistry = [
  { key: 'welcome', component: WelcomeWidget, titleKey: 'dashboard.welcome' },
  { key: 'summaryCards', component: SummaryCardsWidget, titleKey: 'dashboard.summary' },
  { key: 'myTasks', component: MyTasksWidget, titleKey: 'dashboard.myTasks' },
  { key: 'projectList', component: ProjectListWidget, titleKey: 'dashboard.projects' },
  { key: 'activity', component: ActivityWidget, titleKey: 'dashboard.activity' },
  { key: 'notifications', component: NotificationsWidget, titleKey: 'dashboard.notifications' },
  { key: 'shortcuts', component: ShortcutsWidget, titleKey: 'dashboard.shortcuts' },
];
