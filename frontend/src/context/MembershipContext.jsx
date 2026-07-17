import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const MembershipContext = createContext();

export function useMembership() {
  return useContext(MembershipContext);
}

export function MembershipProvider({ children }) {
  const [projectMemberships, setProjectMemberships] = useState([]);
  const [sectionMemberships, setSectionMemberships] = useState([]);
  const [loading, setLoading] = useState(false); // Changed to false initially
  const [initialized, setInitialized] = useState(false); // Track if we've attempted to initialize

  const fetchMemberships = useCallback(async () => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token) {
      setProjectMemberships([]);
      setSectionMemberships([]);
      setLoading(false);
      setInitialized(true);
      return;
    }

    setLoading(true);
    try {
      // Fetch projects with roles
      const resProjects = await fetch('/api/projects/my', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const projects = await resProjects.json();
      setProjectMemberships(projects.projects || projects);
      
      // Fetch all section memberships for the user
      const resSections = await fetch('/api/sections/my', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const sections = await resSections.json();
      let memberships = [];
      if (Array.isArray(sections)) {
        memberships = sections;
      } else if (sections.sections && Array.isArray(sections.sections)) {
        memberships = sections.sections;
      } // else leave as []
      setSectionMemberships(memberships);
    } catch (err) {
      setProjectMemberships([]);
      setSectionMemberships([]);
      console.error('[MembershipContext] Error fetching memberships:', err);
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  }, []);

  useEffect(() => {
    // Only fetch if we haven't initialized yet
    if (!initialized) {
      fetchMemberships();
    }
  }, [fetchMemberships, initialized]);

  // Listen for login events to refresh memberships
  useEffect(() => {
    const handleUserLogin = () => {
      setInitialized(false); // Reset to allow re-fetching
      fetchMemberships();
    };

    const handleUserLogout = () => {
      setProjectMemberships([]);
      setSectionMemberships([]);
      setLoading(false);
      setInitialized(false);
    };

    const handleStorageChange = (e) => {
      if (e.key === 'token') {
        if (!e.newValue) {
          // Token was removed
          setProjectMemberships([]);
          setSectionMemberships([]);
          setLoading(false);
          setInitialized(false);
        } else if (e.oldValue !== e.newValue) {
          // Token was updated
          setInitialized(false);
          fetchMemberships();
        }
      }
    };

    // Periodic token validation (every 5 minutes)
    const tokenValidationInterval = setInterval(() => {
      const token = localStorage.getItem('token');
      if (token && initialized) {
        // Check if token is still valid by making a simple API call
        fetch('/api/health', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
          .then(res => {
            if (res.status === 401 || res.status === 403) {
              console.log('[MembershipContext] Token validation failed, clearing memberships...');
              setProjectMemberships([]);
              setSectionMemberships([]);
              setLoading(false);
              setInitialized(false);
            }
          })
          .catch(() => {
            // Network error, don't clear memberships
          });
      }
    }, 5 * 60 * 1000); // 5 minutes

    window.addEventListener('userLogin', handleUserLogin);
    window.addEventListener('userLogout', handleUserLogout);
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('userLogin', handleUserLogin);
      window.removeEventListener('userLogout', handleUserLogout);
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(tokenValidationInterval);
    };
  }, [fetchMemberships, initialized]);

  const isProjectAdmin = useCallback(
    (projectId) => {
      return projectMemberships.some(
        (p) => p.id === projectId && (p.role === 'admin' || p.role === 'project_admin')
      );
    },
    [projectMemberships]
  );

  function getSectionAccessLevel(sectionId) {
    // Support both 'section_id' and 'id' for compatibility
    const section = sectionMemberships.find((s) => (s.section_id === sectionId || s.id === sectionId));
    return section ? section.access_level : null;
  }

  return (
    <MembershipContext.Provider value={{
      projectMemberships,
      sectionMemberships,
      isProjectAdmin,
      getSectionAccessLevel,
      loading,
      initialized,
      fetchMemberships // Expose this for manual refresh
    }}>
      {children}
    </MembershipContext.Provider>
  );
} 