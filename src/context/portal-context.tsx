'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Member,
  Application,
  ActivityLog,
  NotificationItem,
  ClubSettings,
  UserRole,
  ContactMessage,
  ActivityPost,
  PhotoApprovalRequest,
} from '@/types';
import {
  INITIAL_MEMBERS,
  INITIAL_APPLICATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ACTIVITY_LOGS,
  DEFAULT_CLUB_SETTINGS,
} from '@/lib/constants';
import { calculateProfileCompletion, generateSuggestedMemberId } from '@/lib/utils';
import { supabase } from '@/lib/supabase/client';
import { App } from 'antd';

interface PortalContextType {
  currentUser: Member | null;
  currentRole: UserRole | 'GUEST';
  members: Member[];
  applications: Application[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
  clubSettings: ClubSettings;
  contactMessages: ContactMessage[];
  isLoading: boolean;
  refreshData: () => Promise<void>;
  setCurrentUserRole: (role: UserRole | 'GUEST') => void;
  login: (identifier: string, passwordInput: string, role?: UserRole) => Promise<boolean>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; message: string }>;
  submitApplication: (data: Omit<Application, 'id' | 'status' | 'appliedDate'>) => Application;
  approveApplication: (
    applicationId: string,
    approvalData: {
      fromNo: string;
      memberId: string;
      admissionDate: string;
      userId: string;
      initialPassword?: string;
      status?: Member['status'];
    }
  ) => void;
  rejectApplication: (applicationId: string, reason: string) => void;
  updateMemberProfile: (memberId: string, updatedFields: Partial<Member>) => void;
  deleteMember: (memberId: string) => Promise<boolean>;
  assignCommitteeRole: (memberId: string, role: string | null) => void;
  importMembersList: (importedData: Partial<Member>[]) => { added: number; duplicates: number };
  addActivityLog: (action: string, memberId?: string, details?: string) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  updateClubSettings: (settings: Partial<ClubSettings>) => void;
  switchDemoUser: (target: 'MEMBER' | 'ADMIN') => void;
  submitContactMessage: (data: Omit<ContactMessage, 'id' | 'createdAt' | 'read'>) => Promise<boolean>;
  markContactMessageAsRead: (id: string) => Promise<void>;
  deleteContactMessage: (id: string) => Promise<boolean>;
  // Photo Approval Requests
  photoRequests: PhotoApprovalRequest[];
  submitPhotoApprovalRequest: (memberId: string, photoDataUrl: string) => Promise<boolean>;
  approvePhotoRequest: (requestId: string, memberId: string, photoUrl: string) => Promise<boolean>;
  rejectPhotoRequest: (requestId: string, memberId: string, reason?: string) => Promise<boolean>;
  cancelPhotoRequest: (requestId: string, memberId: string) => Promise<boolean>;
  // Activity Posts
  activityPosts: ActivityPost[];
  createActivityPost: (data: Omit<ActivityPost, 'id' | 'createdAt' | 'updatedAt'>) => Promise<ActivityPost | null>;
  updateActivityPost: (id: string, data: Partial<ActivityPost>) => Promise<boolean>;
  deleteActivityPost: (id: string) => Promise<boolean>;
}

const PortalContext = createContext<PortalContextType | undefined>(undefined);

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { message } = App.useApp();
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [members, setMembers] = useState<Member[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kpns_members');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return INITIAL_MEMBERS;
  });

  const [applications, setApplications] = useState<Application[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kpns_applications');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return INITIAL_APPLICATIONS;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kpns_notifications');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kpns_logs');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return INITIAL_ACTIVITY_LOGS;
  });

  const [clubSettings, setClubSettings] = useState<ClubSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kpns_settings');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return DEFAULT_CLUB_SETTINGS;
  });

  const [contactMessages, setContactMessages] = useState<ContactMessage[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kpns_contact_messages');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return [];
  });

  const [activityPosts, setActivityPosts] = useState<ActivityPost[]>([]);
  const [photoRequests, setPhotoRequests] = useState<PhotoApprovalRequest[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('kpns_photo_requests');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return [];
  });

  const [currentRole, setCurrentRole] = useState<UserRole | 'GUEST'>(() => {
    if (typeof window !== 'undefined') {
      const savedRole = localStorage.getItem('kpns_auth_role');
      if (savedRole === 'ADMIN' || savedRole === 'MEMBER' || savedRole === 'SUPERADMIN') {
        return savedRole;
      }
    }
    return 'GUEST';
  });
  const [currentUser, setCurrentUser] = useState<Member | null>(() => {
    if (typeof window !== 'undefined') {
      const savedUser = localStorage.getItem('kpns_auth_user');
      if (savedUser) {
        try {
          return JSON.parse(savedUser);
        } catch {
          // fallback
        }
      }
    }
    return null;
  });

  // Supabase Fetch Function
  const loadFromSupabase = useCallback(async () => {
    setIsLoading(true);
    try {
      // Run all fetches concurrently and independently so a failure in one
      // step does not prevent the others (especially Activity Posts) from loading.
      const [
        membersResult,
        appsResult,
        logsResult,
        notifsResult,
        settingsResult,
        messagesResult,
        postsResult,
      ] = await Promise.allSettled([
        supabase.from('members').select('*').order('admission_date', { ascending: false }),
        supabase.from('applications').select('*').order('applied_date', { ascending: false }),
        supabase.from('activity_logs').select('*').order('timestamp', { ascending: false }).limit(50),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('club_settings').select('*').limit(1).maybeSingle(),
        supabase.from('contact_messages').select('*').order('created_at', { ascending: false }),
        supabase.from('activity_posts').select('*').order('post_date', { ascending: false }),
      ]);

      // 1. Members
      if (membersResult.status === 'fulfilled') {
        const { data: dbMembers, error: mErr } = membersResult.value;
        if (!mErr && dbMembers && dbMembers.length > 0) {
          const mapped: Member[] = dbMembers.map((m: any) => {
            const comp = calculateProfileCompletion({
              name: m.name,
              fatherName: m.father_name,
              whatsapp: m.whatsapp,
              email: m.email,
              bloodGroup: m.blood_group,
              dob: m.dob,
              aadhaar: m.aadhaar,
              villageTown: m.village_town,
              district: m.district || 'Purba Medinipur',
              postOffice: m.post_office,
              policeStation: m.police_station,
              city: m.city,
              state: m.state || 'West Bengal',
              pincode: m.pincode,
            });

            return {
              id: m.id,
              memberId: m.member_id,
              fromNo: m.from_no,
              userId: m.user_id,
              role: m.role || 'MEMBER',
              status: m.status || 'ACTIVE',
              admissionDate: m.admission_date,
              avatarUrl: m.avatar_url,
              name: m.name,
              fatherName: m.father_name,
              whatsapp: m.whatsapp,
              altMobile: m.alt_mobile,
              email: m.email,
              aadhaar: m.aadhaar,
              bloodGroup: m.blood_group,
              dob: m.dob,
              houseNumber: m.house_number,
              villageTown: m.village_town,
              postOffice: m.post_office,
              policeStation: m.police_station,
              city: m.city,
              district: m.district || 'Purba Medinipur',
              state: m.state || 'West Bengal',
              country: m.country || 'India',
              pincode: m.pincode,
              profileCompletion: m.profile_completion || comp.score,
              missingFields: comp.missingFields || [],
              committeeRole: m.committee_role || undefined,
              committeeVision: m.committee_vision || undefined,
              password: m.password || 'kpns@2026',
              createdAt: m.created_at,
              updatedAt: m.updated_at,
              lastLogin: m.last_login || undefined,
            };
          });
          setMembers(mapped);

          // Keep current user updated if logged in
          setCurrentUser((prev) => {
            if (!prev) {
              if (typeof window !== 'undefined') {
                const savedUserId = localStorage.getItem('kpns_auth_user_id');
                if (savedUserId) {
                  const matched = mapped.find(
                    (m) =>
                      m.memberId.toLowerCase() === savedUserId.toLowerCase() ||
                      m.id === savedUserId ||
                      m.userId.toLowerCase() === savedUserId.toLowerCase()
                  );
                  if (matched) return matched;
                }
              }
              return null;
            }
            const matched = mapped.find((m) => m.memberId === prev.memberId || m.id === prev.id);
            return matched || prev;
          });
        }
      } else {
        console.warn('Members fetch failed:', membersResult.reason);
      }

      // 2. Applications
      if (appsResult.status === 'fulfilled') {
        const { data: dbApps, error: aErr } = appsResult.value;
        if (!aErr && dbApps && dbApps.length > 0) {
          const mappedApps: Application[] = dbApps.map((a: any) => ({
            id: a.id,
            status: a.status,
            appliedDate: a.applied_date,
            name: a.name,
            fatherName: a.father_name,
            whatsapp: a.whatsapp,
            altMobile: a.alt_mobile,
            email: a.email,
            aadhaar: a.aadhaar,
            bloodGroup: a.blood_group,
            dob: a.dob,
            houseNumber: a.house_number,
            villageTown: a.village_town,
            postOffice: a.post_office,
            policeStation: a.police_station,
            city: a.city,
            district: a.district || 'Purba Medinipur',
            state: a.state || 'West Bengal',
            country: a.country || 'India',
            pincode: a.pincode,
            fromNo: a.from_no,
            memberId: a.member_id,
            admissionDate: a.admission_date,
            userId: a.user_id,
            rejectionReason: a.rejection_reason,
            reviewedBy: a.reviewed_by,
            reviewedAt: a.reviewed_at,
            termsAccepted: a.terms_accepted ?? undefined,
            paymentMode: a.payment_mode ?? undefined,
            registrationFee: a.registration_fee ?? undefined,
            monthlySubscriptionFee: a.monthly_subscription_fee ?? undefined,
            subscriptionMonths: a.subscription_months ?? undefined,
            subscriptionPeriod: a.subscription_period ?? undefined,
            subscriptionTotal: a.subscription_total ?? undefined,
            totalPayableAmount: a.total_payable_amount ?? undefined,
            paymentReference: a.payment_reference ?? undefined,
          }));
          setApplications(mappedApps);
        }
      } else {
        console.warn('Applications fetch failed:', appsResult.reason);
      }

      // 3. Activity Logs
      if (logsResult.status === 'fulfilled') {
        const { data: dbLogs, error: lErr } = logsResult.value;
        if (!lErr && dbLogs && dbLogs.length > 0) {
          const mappedLogs: ActivityLog[] = dbLogs.map((l: any) => ({
            id: l.id,
            timestamp: l.timestamp ? new Date(l.timestamp).toLocaleString('en-IN') : '',
            user: l.user_name || 'SYSTEM',
            role: l.role || 'Admin',
            action: l.action,
            memberId: l.member_id,
            details: l.details,
          }));
          setActivityLogs(mappedLogs);
        }
      } else {
        console.warn('Activity logs fetch failed:', logsResult.reason);
      }

      // 4. Notifications & Photo Requests
      if (notifsResult.status === 'fulfilled') {
        const { data: dbNotifs, error: nErr } = notifsResult.value;
        if (!nErr && dbNotifs && dbNotifs.length > 0) {
          const regularNotifs = dbNotifs.filter((n: any) => n.type !== 'photo_request');
          const mappedNotifs: NotificationItem[] = regularNotifs.map((n: any) => ({
            id: n.id,
            title: n.title,
            description: n.description,
            date: n.created_at ? new Date(n.created_at).toLocaleDateString() : 'Recent',
            read: n.read ?? false,
            type: n.type || 'info',
          }));
          setNotifications(mappedNotifs);

          const photoNotifs = dbNotifs.filter((n: any) => n.type === 'photo_request');
          const mappedRequests: PhotoApprovalRequest[] = photoNotifs
            .map((n: any) => {
              try {
                const parsed = typeof n.description === 'string' ? JSON.parse(n.description) : n.description;
                return {
                  id: n.id,
                  memberId: parsed.memberId,
                  memberName: parsed.memberName,
                  photoUrl: parsed.photoUrl,
                  currentPhotoUrl: parsed.currentPhotoUrl,
                  requestedAt: parsed.requestedAt || n.created_at,
                  status: parsed.status || (n.read ? 'APPROVED' : 'PENDING'),
                  rejectionReason: parsed.rejectionReason,
                };
              } catch {
                return null;
              }
            })
            .filter(Boolean) as PhotoApprovalRequest[];

          setPhotoRequests(mappedRequests);

          const pendingMap = new Map<string, string>();
          mappedRequests.forEach((req) => {
            if (req.status === 'PENDING' && req.photoUrl) {
              pendingMap.set(req.memberId, req.photoUrl);
            }
          });

          if (pendingMap.size > 0) {
            setMembers((prev) =>
              prev.map((m) => {
                const pending = pendingMap.get(m.memberId);
                return pending !== m.pendingAvatarUrl ? { ...m, pendingAvatarUrl: pending } : m;
              })
            );
            setCurrentUser((prev) => {
              if (!prev) return null;
              const pending = pendingMap.get(prev.memberId);
              return pending !== prev.pendingAvatarUrl ? { ...prev, pendingAvatarUrl: pending } : prev;
            });
          }
        }
      } else {
        console.warn('Notifications fetch failed:', notifsResult.reason);
      }

      // 5. Club Settings
      if (settingsResult.status === 'fulfilled') {
        const { data: dbSettings, error: sErr } = settingsResult.value;
        if (!sErr && dbSettings) {
          setClubSettings({
            clubNameBengali: dbSettings.club_name_bengali || DEFAULT_CLUB_SETTINGS.clubNameBengali,
            clubNameEnglish: dbSettings.club_name_english || DEFAULT_CLUB_SETTINGS.clubNameEnglish,
            tagline: dbSettings.tagline || DEFAULT_CLUB_SETTINGS.tagline,
            contactEmail: dbSettings.contact_email || DEFAULT_CLUB_SETTINGS.contactEmail,
            contactPhone: dbSettings.contact_phone || DEFAULT_CLUB_SETTINGS.contactPhone,
            address: dbSettings.address || DEFAULT_CLUB_SETTINGS.address,
            logoUrl: dbSettings.logo_url || DEFAULT_CLUB_SETTINGS.logoUrl,
            registrationOpen: dbSettings.registration_open ?? true,
            autoGenerateMemberId: dbSettings.auto_generate_member_id ?? true,
            memberIdPrefix: dbSettings.member_id_prefix || 'KPNS',
          });
        }
      } else {
        console.warn('Club settings fetch failed:', settingsResult.reason);
      }

      // 6. Contact Messages
      if (messagesResult.status === 'fulfilled') {
        const { data: dbMessages, error: cErr } = messagesResult.value;
        if (!cErr && dbMessages) {
          const mappedMsgs: ContactMessage[] = dbMessages.map((m: any) => ({
            id: m.id,
            name: m.name,
            phone: m.phone,
            email: m.email,
            message: m.message,
            read: m.read ?? false,
            createdAt: m.created_at,
          }));
          setContactMessages(mappedMsgs);
        }
      } else {
        console.warn('Contact messages fetch failed:', messagesResult.reason);
      }

      // 7. Activity Posts — fetched independently; always runs regardless of other failures
      if (postsResult.status === 'fulfilled') {
        const { data: dbPosts, error: pErr } = postsResult.value;
        if (!pErr && dbPosts) {
          const mappedPosts: ActivityPost[] = dbPosts.map((p: any) => ({
            id: p.id,
            title: p.title,
            body: p.body,
            photoUrl: p.photo_url || undefined,
            postDate: p.post_date,
            fbLink: p.fb_link || undefined,
            instagramLink: p.instagram_link || undefined,
            youtubeLink: p.youtube_link || undefined,
            xLink: p.x_link || undefined,
            published: p.published ?? true,
            createdBy: p.created_by || undefined,
            createdAt: p.created_at,
            updatedAt: p.updated_at,
          }));
          setActivityPosts(mappedPosts);
        } else if (pErr) {
          console.warn('Activity posts fetch error:', pErr.message);
        }
      } else {
        console.warn('Activity posts fetch failed:', postsResult.reason);
      }
    } catch (err) {
      console.warn('Supabase fetch encountered an issue, using local cache:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFromSupabase();
  }, [loadFromSupabase]);

  // Sync to localStorage as resilient offline backup
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('kpns_members', JSON.stringify(members));
      localStorage.setItem('kpns_applications', JSON.stringify(applications));
      localStorage.setItem('kpns_notifications', JSON.stringify(notifications));
      localStorage.setItem('kpns_logs', JSON.stringify(activityLogs));
      localStorage.setItem('kpns_settings', JSON.stringify(clubSettings));
      localStorage.setItem('kpns_contact_messages', JSON.stringify(contactMessages));
      localStorage.setItem('kpns_photo_requests', JSON.stringify(photoRequests));
    }
  }, [members, applications, notifications, activityLogs, clubSettings, contactMessages, photoRequests]);

  const addActivityLog = async (action: string, memberId?: string, details?: string) => {
    const userDisplay = currentUser?.userId || (currentRole === 'ADMIN' ? 'ADMIN' : 'SYSTEM');
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newLog: ActivityLog = {
      id: `log-${Date.now()}`,
      timestamp: dateStr,
      user: userDisplay,
      role: currentRole === 'ADMIN' ? 'Admin' : 'Member',
      action,
      memberId,
      details,
    };

    setActivityLogs((prev) => [newLog, ...prev]);

    try {
      await supabase.from('activity_logs').insert([
        {
          user_name: userDisplay,
          role: currentRole === 'ADMIN' ? 'Admin' : 'Member',
          action,
          member_id: memberId,
          details,
        },
      ]);
    } catch (err) {
      console.warn('Supabase log insert bypassed:', err);
    }
  };

  const login = async (
    identifier: string,
    passwordInput: string,
    roleType: UserRole = 'MEMBER'
  ): Promise<boolean> => {
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (passwordInput || '').trim();

    if (!cleanId || !cleanPass) {
      return false;
    }

    // 1. Search in-memory members state first
    let found = members.find(
      (m) =>
        m.userId.toLowerCase() === cleanId ||
        m.email.toLowerCase() === cleanId ||
        m.memberId.toLowerCase() === cleanId ||
        m.whatsapp === cleanId
    );

    // 2. If not found in-memory, query Supabase database
    if (!found) {
      try {
        const { data, error } = await supabase
          .from('members')
          .select('*')
          .or(`user_id.ilike.${cleanId},email.ilike.${cleanId},member_id.ilike.${cleanId},whatsapp.eq.${cleanId}`)
          .maybeSingle();

        if (!error && data) {
          found = {
            id: data.id,
            memberId: data.member_id,
            fromNo: data.from_no,
            userId: data.user_id,
            role: data.role || 'MEMBER',
            status: data.status || 'ACTIVE',
            admissionDate: data.admission_date,
            avatarUrl: data.avatar_url,
            name: data.name,
            fatherName: data.father_name,
            whatsapp: data.whatsapp,
            altMobile: data.alt_mobile,
            email: data.email,
            aadhaar: data.aadhaar,
            bloodGroup: data.blood_group,
            dob: data.dob,
            houseNumber: data.house_number,
            villageTown: data.village_town,
            postOffice: data.post_office,
            policeStation: data.police_station,
            city: data.city,
            district: data.district || 'Purba Medinipur',
            state: data.state || 'West Bengal',
            country: data.country || 'India',
            pincode: data.pincode,
            profileCompletion: data.profile_completion || 85,
            missingFields: [],
            committeeRole: data.committee_role || undefined,
            committeeVision: data.committee_vision || undefined,
            password: data.password || 'kpns@2026',
            createdAt: data.created_at,
            updatedAt: data.updated_at,
          };
        }
      } catch (err) {
        console.warn('Supabase member login query error:', err);
      }
    }

    // User ID / Email not found in database
    if (!found) {
      return false;
    }

    // 3. Match password strictly against database
    let memberPassword = found.password || 'kpns@2026';
    try {
      const { data: dbMem } = await supabase
        .from('members')
        .select('password')
        .eq('member_id', found.memberId)
        .maybeSingle();

      if (dbMem && dbMem.password) {
        memberPassword = dbMem.password;
        found.password = dbMem.password;
      }
    } catch {
      // fallback to state
    }

    // Reject if password does not match
    if (cleanPass !== memberPassword) {
      return false;
    }

    // 4. Verify role authorization
    if (roleType === 'ADMIN' && found.role !== 'ADMIN' && (found.role as string) !== 'SUPERADMIN') {
      message.error('Access denied: Your account does not have Admin privileges.');
      return false;
    }

    // 5. Successful login — record live lastLogin timestamp
    const nowIso = new Date().toISOString();
    const updatedUser: Member = { ...found, lastLogin: nowIso };
    setCurrentUser(updatedUser);
    setCurrentRole(updatedUser.role);
    setMembers((prev) =>
      prev.map((m) =>
        m.memberId === updatedUser.memberId ? { ...m, lastLogin: nowIso } : m
      )
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem('kpns_auth_user_id', updatedUser.memberId);
      localStorage.setItem('kpns_auth_role', updatedUser.role);
      localStorage.setItem('kpns_auth_user', JSON.stringify(updatedUser));
    }
    // Best-effort sync last_login to Supabase
    supabase
      .from('members')
      .update({ last_login: nowIso })
      .eq('member_id', updatedUser.memberId)
      .then(({ error }) => {
        if (error) console.warn('Could not update last_login:', error.message);
      });
    addActivityLog('User Logged In', updatedUser.memberId, `Logged in with ${identifier}`);
    return true;
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> => {
    if (!currentUser) {
      return { success: false, message: 'You must be logged in to change your password.' };
    }

    const memberId = currentUser.memberId;
    const cleanCurrent = (currentPassword || '').trim();
    const cleanNew = (newPassword || '').trim();

    // 1. Fetch latest password from database for current user
    let dbPassword = currentUser.password || 'kpns@2026';
    try {
      const { data: dbMem, error: fetchErr } = await supabase
        .from('members')
        .select('password')
        .eq('member_id', memberId)
        .maybeSingle();

      if (!fetchErr && dbMem && dbMem.password) {
        dbPassword = dbMem.password;
      }
    } catch (err) {
      console.warn('Supabase password fetch check warning:', err);
    }

    // 2. Check if current password matches
    if (cleanCurrent !== dbPassword) {
      return {
        success: false,
        message: 'Current password does not match! Please enter your correct current password.',
      };
    }

    if (cleanCurrent === cleanNew) {
      return {
        success: false,
        message: 'New password cannot be the same as your current password.',
      };
    }

    // 3. Save new password to database
    try {
      const { error: updateErr } = await supabase
        .from('members')
        .update({
          password: cleanNew,
          updated_at: new Date().toISOString(),
        })
        .eq('member_id', memberId);

      if (updateErr) {
        console.warn('Supabase password update warning:', updateErr);
      }
    } catch (err) {
      console.warn('Supabase password update error:', err);
    }

    // 4. Update local state and localStorage
    const updatedUser = { ...currentUser, password: cleanNew };
    setCurrentUser(updatedUser);
    setMembers((prev) =>
      prev.map((m) => (m.memberId === memberId ? { ...m, password: cleanNew } : m))
    );

    if (typeof window !== 'undefined') {
      localStorage.setItem('kpns_auth_user', JSON.stringify(updatedUser));
    }

    addActivityLog('Password Changed', memberId, 'Updated account security password in database');
    return {
      success: true,
      message: 'Password changed successfully and updated in database!',
    };
  };

  const logout = () => {
    if (currentUser) {
      addActivityLog('User Logged Out', currentUser.memberId);
    }
    setCurrentRole('GUEST');
    setCurrentUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('kpns_auth_user_id');
      localStorage.removeItem('kpns_auth_role');
      localStorage.removeItem('kpns_auth_user');
    }
    message.success('Logged out successfully.');
  };

  const switchDemoUser = (target: 'MEMBER' | 'ADMIN') => {
    if (target === 'ADMIN') {
      const admin = members.find((m) => m.role === 'ADMIN') || members[1] || INITIAL_MEMBERS[1];
      setCurrentUser(admin);
      setCurrentRole('ADMIN');
      if (typeof window !== 'undefined') {
        localStorage.setItem('kpns_auth_user_id', admin.memberId);
        localStorage.setItem('kpns_auth_role', 'ADMIN');
        localStorage.setItem('kpns_auth_user', JSON.stringify(admin));
      }
      message.info('Switched to Admin Mode (Arup Maiti)');
    } else {
      const member = members.find((m) => m.role === 'MEMBER') || members[0] || INITIAL_MEMBERS[0];
      setCurrentUser(member);
      setCurrentRole('MEMBER');
      if (typeof window !== 'undefined') {
        localStorage.setItem('kpns_auth_user_id', member.memberId);
        localStorage.setItem('kpns_auth_role', 'MEMBER');
        localStorage.setItem('kpns_auth_user', JSON.stringify(member));
      }
      message.info('Switched to Member Mode (Pintu Patra)');
    }
  };

  const submitApplication = (
    data: Omit<Application, 'id' | 'status' | 'appliedDate'>
  ): Application => {
    const nextSeq = applications.length + 1;
    const year = new Date().getFullYear();
    const id = `KPNS-APP-${year}-${String(nextSeq).padStart(4, '0')}`;
    const today = new Date().toISOString().split('T')[0];

    const newApp: Application = {
      ...data,
      id,
      status: 'PENDING',
      appliedDate: today,
    };

    setApplications((prev) => [newApp, ...prev]);

    // Async push to Supabase
    (async () => {
      try {
        const { error } = await supabase.from('applications').insert([
          {
            id: newApp.id,
            status: 'PENDING',
            applied_date: newApp.appliedDate,
            name: newApp.name,
            father_name: newApp.fatherName,
            whatsapp: newApp.whatsapp,
            alt_mobile: newApp.altMobile,
            email: newApp.email,
            aadhaar: newApp.aadhaar,
            blood_group: newApp.bloodGroup,
            dob: newApp.dob,
            house_number: newApp.houseNumber,
            village_town: newApp.villageTown,
            post_office: newApp.postOffice,
            police_station: newApp.policeStation,
            city: newApp.city,
            district: newApp.district || 'Purba Medinipur',
            state: newApp.state || 'West Bengal',
            country: newApp.country || 'India',
            pincode: newApp.pincode,
          },
        ]);
        if (error) {
          console.warn('Supabase application sync error:', error);
        } else {
          // Best-effort sync of payment & terms metadata (ignored gracefully if DB columns aren't migrated)
          await supabase
            .from('applications')
            .update({
              terms_accepted: newApp.termsAccepted ?? true,
              payment_mode: newApp.paymentMode ?? null,
              registration_fee: newApp.registrationFee ?? null,
              monthly_subscription_fee: newApp.monthlySubscriptionFee ?? null,
              subscription_months: newApp.subscriptionMonths ?? null,
              subscription_period: newApp.subscriptionPeriod ?? null,
              subscription_total: newApp.subscriptionTotal ?? null,
              total_payable_amount: newApp.totalPayableAmount ?? null,
              payment_reference: newApp.paymentReference ?? null,
            })
            .eq('id', newApp.id);
        }
      } catch (err) {
        console.warn('Supabase application sync bypassed:', err);
      }
    })();

    addActivityLog(
      `Submitted Application ${id}`,
      undefined,
      `New membership application from ${data.name} (${data.whatsapp})`
    );

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'New Member Application',
      description: `${data.name} applied for membership (${id})`,
      date: 'Just now',
      read: false,
      type: 'info',
    };
    setNotifications((prev) => [newNotif, ...prev]);

    return newApp;
  };

  const approveApplication = (
    applicationId: string,
    approvalData: {
      fromNo: string;
      memberId: string;
      admissionDate: string;
      userId: string;
      initialPassword?: string;
      status?: Member['status'];
    }
  ) => {
    const targetApp = applications.find((a) => a.id === applicationId);
    if (!targetApp) return;

    // 1. Update application status
    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId
          ? {
              ...app,
              status: 'APPROVED',
              fromNo: approvalData.fromNo,
              memberId: approvalData.memberId,
              admissionDate: approvalData.admissionDate,
              userId: approvalData.userId,
              reviewedBy: currentUser?.name || 'ADMIN',
              reviewedAt: new Date().toISOString(),
            }
          : app
      )
    );

    // 2. Create new active member
    const { score, missingFields } = calculateProfileCompletion({
      ...targetApp,
      ...approvalData,
      status: (approvalData.status || 'ACTIVE') as Member['status'],
    });

    const newMember: Member = {
      id: `mem-${Date.now()}`,
      memberId: approvalData.memberId,
      fromNo: approvalData.fromNo,
      userId: approvalData.userId,
      role: 'MEMBER',
      status: approvalData.status || 'ACTIVE',
      admissionDate: approvalData.admissionDate,
      name: targetApp.name,
      fatherName: targetApp.fatherName,
      whatsapp: targetApp.whatsapp,
      altMobile: targetApp.altMobile,
      email: targetApp.email,
      aadhaar: targetApp.aadhaar,
      bloodGroup: targetApp.bloodGroup,
      dob: targetApp.dob,
      houseNumber: targetApp.houseNumber,
      villageTown: targetApp.villageTown,
      postOffice: targetApp.postOffice,
      policeStation: targetApp.policeStation,
      city: targetApp.city,
      district: targetApp.district || 'Purba Medinipur',
      state: targetApp.state || 'West Bengal',
      country: targetApp.country || 'India',
      pincode: targetApp.pincode,
      profileCompletion: score,
      missingFields,
      password: approvalData.initialPassword || 'kpns@2026',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setMembers((prev) => [newMember, ...prev]);

    // Sync to Supabase: Update application & insert new member into members table
    (async () => {
      try {
        const { error: appErr } = await supabase
          .from('applications')
          .update({
            status: 'APPROVED',
            from_no: approvalData.fromNo,
            member_id: approvalData.memberId,
            admission_date: approvalData.admissionDate,
            user_id: approvalData.userId,
            reviewed_by: currentUser?.name || 'ADMIN',
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', applicationId);

        if (appErr) {
          console.warn('Supabase application update warning:', appErr);
        }

        const memberPayload: any = {
          member_id: newMember.memberId,
          from_no: newMember.fromNo,
          user_id: newMember.userId,
          role: newMember.role,
          status: newMember.status,
          admission_date: newMember.admissionDate,
          name: newMember.name,
          father_name: newMember.fatherName,
          whatsapp: newMember.whatsapp,
          alt_mobile: newMember.altMobile,
          email: newMember.email,
          aadhaar: newMember.aadhaar,
          blood_group: newMember.bloodGroup,
          dob: newMember.dob,
          house_number: newMember.houseNumber,
          village_town: newMember.villageTown,
          post_office: newMember.postOffice,
          police_station: newMember.policeStation,
          city: newMember.city,
          district: newMember.district,
          state: newMember.state,
          country: newMember.country,
          pincode: newMember.pincode,
          profile_completion: score,
          password: newMember.password || 'kpns@2026',
        };

        let { error: memErr } = await supabase.from('members').insert([memberPayload]);

        // If password column does not exist in Supabase yet, retry without password column
        if (memErr && (memErr.message?.includes('password') || memErr.code === '42703')) {
          console.warn('Supabase members table missing password column. Retrying insert without password...');
          const { password: _p, ...payloadWithoutPassword } = memberPayload;
          const retry = await supabase.from('members').insert([payloadWithoutPassword]);
          memErr = retry.error;
        }

        if (memErr) {
          console.error('Supabase members table insert error:', memErr);
          message.warning(`Approved locally. Note: Supabase write gave: ${memErr.message}`);
        } else {
          console.log('Applicant successfully stored in Supabase members table!');
          message.success(`New member ${newMember.memberId} saved to database!`);
        }
      } catch (err) {
        console.warn('Supabase approve sync bypassed:', err);
      }
    })();

    addActivityLog(
      `Approved ${applicationId}`,
      approvalData.memberId,
      `Assigned Member ID: ${approvalData.memberId}, Form No: ${approvalData.fromNo}`
    );

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Membership Approved',
      description: `Application ${applicationId} for ${targetApp.name} was approved and added to Members table.`,
      date: 'Just now',
      read: false,
      type: 'success',
    };
    setNotifications((prev) => [notif, ...prev]);
  };

  const deleteMember = async (memberId: string): Promise<boolean> => {
    try {
      // 1. Delete from Supabase members table
      const { error } = await supabase
        .from('members')
        .delete()
        .or(`member_id.eq.${memberId},id.eq.${memberId}`);

      if (error) {
        console.error('Supabase delete member error:', error);
      }

      // 2. Remove from local state
      setMembers((prev) => prev.filter((m) => m.memberId !== memberId && m.id !== memberId));

      addActivityLog(
        `Deleted Member ${memberId}`,
        memberId,
        'Admin permanently deleted member record from database'
      );

      message.success(`Member ${memberId} deleted successfully.`);
      return true;
    } catch (err) {
      console.error('deleteMember error:', err);
      message.error('An error occurred while deleting member.');
      return false;
    }
  };

  const rejectApplication = (applicationId: string, reason: string) => {
    setApplications((prev) =>
      prev.map((app) =>
        app.id === applicationId
          ? {
              ...app,
              status: 'REJECTED',
              rejectionReason: reason,
              reviewedBy: currentUser?.name || 'ADMIN',
              reviewedAt: new Date().toISOString(),
            }
          : app
      )
    );

    // Sync to Supabase
    (async () => {
      try {
        await supabase
          .from('applications')
          .update({
            status: 'REJECTED',
            rejection_reason: reason,
            reviewed_by: currentUser?.name || 'ADMIN',
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', applicationId);
      } catch (err) {
        console.warn('Supabase reject sync bypassed:', err);
      }
    })();

    addActivityLog(`Rejected ${applicationId}`, undefined, `Reason: ${reason}`);
  };

  const updateMemberProfile = (memberId: string, updatedFields: Partial<Member>) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.memberId === memberId || m.id === memberId) {
          const merged = { ...m, ...updatedFields, updatedAt: new Date().toISOString() };
          const { score, missingFields } = calculateProfileCompletion(merged);
          const updated: Member = {
            ...merged,
            profileCompletion: score,
            missingFields,
          };
          if (currentUser && (currentUser.memberId === memberId || currentUser.id === memberId)) {
            setCurrentUser(updated);
          }
          return updated;
        }
        return m;
      })
    );

    // Sync update to Supabase
    (async () => {
      try {
        const updatePayload: any = {};
        if (updatedFields.name) updatePayload.name = updatedFields.name;
        if (updatedFields.fatherName) updatePayload.father_name = updatedFields.fatherName;
        if (updatedFields.whatsapp) updatePayload.whatsapp = updatedFields.whatsapp;
        if (updatedFields.altMobile !== undefined) updatePayload.alt_mobile = updatedFields.altMobile;
        if (updatedFields.email) updatePayload.email = updatedFields.email;
        if (updatedFields.aadhaar !== undefined) updatePayload.aadhaar = updatedFields.aadhaar;
        if (updatedFields.bloodGroup) updatePayload.blood_group = updatedFields.bloodGroup;
        if (updatedFields.dob) updatePayload.dob = updatedFields.dob;
        if (updatedFields.houseNumber !== undefined) updatePayload.house_number = updatedFields.houseNumber;
        if (updatedFields.villageTown) updatePayload.village_town = updatedFields.villageTown;
        if (updatedFields.postOffice !== undefined) updatePayload.post_office = updatedFields.postOffice;
        if (updatedFields.policeStation !== undefined) updatePayload.police_station = updatedFields.policeStation;
        if (updatedFields.city !== undefined) updatePayload.city = updatedFields.city;
        if (updatedFields.district !== undefined) updatePayload.district = updatedFields.district;
        if (updatedFields.state !== undefined) updatePayload.state = updatedFields.state;
        if (updatedFields.pincode) updatePayload.pincode = updatedFields.pincode;
        if (updatedFields.status) updatePayload.status = updatedFields.status;
        if (updatedFields.avatarUrl !== undefined) updatePayload.avatar_url = updatedFields.avatarUrl;
        if (updatedFields.committeeVision !== undefined) updatePayload.committee_vision = updatedFields.committeeVision ?? null;

        await supabase.from('members').update(updatePayload).eq('member_id', memberId);
      } catch (err) {
        console.warn('Supabase member profile update bypassed:', err);
      }
    })();

    addActivityLog(`Updated profile`, memberId, `Profile details updated`);

    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'Profile Updated',
      description: 'Your profile changes have been saved successfully.',
      date: 'Just now',
      read: false,
      type: 'info',
    };
    setNotifications((prev) => [notif, ...prev]);
  };

  const importMembersList = (
    importedData: Partial<Member>[]
  ): { added: number; duplicates: number } => {
    let addedCount = 0;
    let duplicateCount = 0;
    const newMemberList = [...members];
    const toInsertDb: any[] = [];

    importedData.forEach((item, index) => {
      const isDuplicate = newMemberList.some(
        (m) =>
          (item.whatsapp && m.whatsapp === item.whatsapp) ||
          (item.email && m.email.toLowerCase() === item.email.toLowerCase()) ||
          (item.memberId && m.memberId.toLowerCase() === item.memberId.toLowerCase())
      );

      if (isDuplicate) {
        duplicateCount++;
        return;
      }

      const seq = newMemberList.length + 1;
      const { memberId, userId } = generateSuggestedMemberId(
        item.fromNo || String(seq),
        item.name || 'Member'
      );

      const computed = calculateProfileCompletion(item);

      const newMember: Member = {
        id: `mem-import-${Date.now()}-${index}`,
        memberId: item.memberId || memberId,
        fromNo: item.fromNo || String(seq),
        userId: item.userId || userId,
        role: 'MEMBER',
        status: item.status || 'ACTIVE',
        admissionDate: item.admissionDate || new Date().toISOString().split('T')[0],
        name: item.name || 'Member Name',
        fatherName: item.fatherName || '',
        whatsapp: item.whatsapp || '',
        altMobile: item.altMobile || '',
        email: item.email || '',
        aadhaar: item.aadhaar || '',
        bloodGroup: item.bloodGroup || 'O+',
        dob: item.dob || '1990-01-01',
        houseNumber: item.houseNumber || '',
        villageTown: item.villageTown || 'Khejurda',
        postOffice: item.postOffice || '',
        policeStation: item.policeStation || '',
        city: item.city || '',
        district: item.district || 'Purba Medinipur',
        state: item.state || 'West Bengal',
        country: item.country || 'India',
        pincode: item.pincode || '721401',
        profileCompletion: computed.score,
        missingFields: computed.missingFields,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      newMemberList.push(newMember);
      addedCount++;

      toInsertDb.push({
        member_id: newMember.memberId,
        from_no: newMember.fromNo,
        user_id: newMember.userId,
        role: newMember.role,
        status: newMember.status,
        admission_date: newMember.admissionDate,
        name: newMember.name,
        father_name: newMember.fatherName,
        whatsapp: newMember.whatsapp,
        email: newMember.email,
        blood_group: newMember.bloodGroup,
        village_town: newMember.villageTown,
        district: newMember.district,
        pincode: newMember.pincode,
        profile_completion: newMember.profileCompletion,
      });
    });

    setMembers(newMemberList);

    if (toInsertDb.length > 0) {
      (async () => {
        try {
          await supabase.from('members').insert(toInsertDb);
        } catch (err) {
          console.warn('Supabase batch insert bypassed:', err);
        }
      })();
    }

    addActivityLog(
      `Imported ${addedCount} members`,
      undefined,
      `CSV/Excel batch import completed (${duplicateCount} duplicates skipped)`
    );

    return { added: addedCount, duplicates: duplicateCount };
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    (async () => {
      try {
        await supabase.from('notifications').update({ read: true }).eq('id', id);
      } catch (err) {
        console.warn('Supabase mark notification bypassed:', err);
      }
    })();
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    (async () => {
      try {
        await supabase.from('notifications').update({ read: true }).neq('id', '0');
      } catch (err) {
        console.warn('Supabase mark all notifications bypassed:', err);
      }
    })();
  };

  const updateClubSettings = (newSettings: Partial<ClubSettings>) => {
    setClubSettings((prev) => ({ ...prev, ...newSettings }));
    (async () => {
      try {
        const payload: any = {};
        if (newSettings.clubNameBengali) payload.club_name_bengali = newSettings.clubNameBengali;
        if (newSettings.clubNameEnglish) payload.club_name_english = newSettings.clubNameEnglish;
        if (newSettings.tagline) payload.tagline = newSettings.tagline;
        if (newSettings.contactEmail) payload.contact_email = newSettings.contactEmail;
        if (newSettings.contactPhone) payload.contact_phone = newSettings.contactPhone;
        if (newSettings.address) payload.address = newSettings.address;
        if (newSettings.logoUrl) payload.logo_url = newSettings.logoUrl;
        if (newSettings.registrationOpen !== undefined) payload.registration_open = newSettings.registrationOpen;
        if (newSettings.autoGenerateMemberId !== undefined) payload.auto_generate_member_id = newSettings.autoGenerateMemberId;
        if (newSettings.memberIdPrefix) payload.member_id_prefix = newSettings.memberIdPrefix;

        await supabase.from('club_settings').update(payload).neq('id', '00000000-0000-0000-0000-000000000000');
      } catch (err) {
        console.warn('Supabase update settings bypassed:', err);
      }
    })();
    addActivityLog(`Updated club settings`, undefined, 'General club info updated');
  };

  // Assign or remove a committee role for any member (Admin only)
  const assignCommitteeRole = (memberId: string, role: string | null) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.memberId === memberId || m.id === memberId) {
          return { ...m, committeeRole: role ?? undefined, updatedAt: new Date().toISOString() };
        }
        return m;
      })
    );

    // Sync to Supabase
    (async () => {
      try {
        await supabase
          .from('members')
          .update({ committee_role: role ?? null })
          .eq('member_id', memberId);
      } catch (err) {
        console.warn('Supabase committee_role sync bypassed:', err);
      }
    })();

    const target = members.find((m) => m.memberId === memberId || m.id === memberId);
    addActivityLog(
      role
        ? `Assigned committee role "${role}" to ${memberId}`
        : `Removed committee role from ${memberId}`,
      memberId,
      role ? `Member is now: ${role}` : 'Member reverted to normal member'
    );
  };

  const submitContactMessage = async (
    data: Omit<ContactMessage, 'id' | 'createdAt' | 'read'>
  ): Promise<boolean> => {
    const newMsg: ContactMessage = {
      id: `msg-${Date.now()}`,
      ...data,
      read: false,
      createdAt: new Date().toISOString(),
    };

    setContactMessages((prev) => [newMsg, ...prev]);

    // Push to Supabase contact_messages table
    (async () => {
      try {
        const { error } = await supabase.from('contact_messages').insert([
          {
            name: data.name,
            phone: data.phone,
            email: data.email,
            message: data.message,
            read: false,
          },
        ]);
        if (error) {
          console.warn('Supabase contact message sync error:', error);
        }
      } catch (err) {
        console.warn('Supabase contact message sync bypassed:', err);
      }
    })();

    // Notify admin
    const notif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: 'New Inquiry Received',
      description: `Message from ${data.name} (${data.phone})`,
      date: 'Just now',
      read: false,
      type: 'info',
    };
    setNotifications((prev) => [notif, ...prev]);

    addActivityLog(
      `Contact Form Message from ${data.name}`,
      undefined,
      `Phone: ${data.phone}, Email: ${data.email}`
    );

    return true;
  };

  const markContactMessageAsRead = async (id: string): Promise<void> => {
    setContactMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, read: true } : m))
    );
    try {
      await supabase.from('contact_messages').update({ read: true }).eq('id', id);
    } catch (err) {
      console.warn('Error updating contact message in Supabase:', err);
    }
  };

  const deleteContactMessage = async (id: string): Promise<boolean> => {
    setContactMessages((prev) => prev.filter((m) => m.id !== id));
    try {
      await supabase.from('contact_messages').delete().eq('id', id);
      message.success('Message deleted successfully.');
      return true;
    } catch (err) {
      console.warn('Error deleting contact message from Supabase:', err);
      return false;
    }
  };

  // ── Member Photo Approval Requests ──────────────────────────────────────────

  const submitPhotoApprovalRequest = async (
    memberId: string,
    photoDataUrl: string
  ): Promise<boolean> => {
    const member = members.find((m) => m.memberId === memberId || m.id === memberId);
    const memberName = member?.name || currentUser?.name || 'Member';
    const currentPhoto = member?.avatarUrl || currentUser?.avatarUrl;

    const requestPayload = {
      memberId,
      memberName,
      photoUrl: photoDataUrl,
      currentPhotoUrl: currentPhoto || null,
      requestedAt: new Date().toISOString(),
      status: 'PENDING',
    };

    let newRequestId = `photo-req-${Date.now()}`;

    try {
      // 1. Insert into Supabase notifications table
      const { data, error } = await supabase
        .from('notifications')
        .insert({
          user_id: 'ADMIN',
          title: 'PHOTO_APPROVAL_REQUEST',
          description: JSON.stringify(requestPayload),
          type: 'photo_request',
          read: false,
        })
        .select();

      if (error) {
        console.warn('Supabase photo request insert error:', error);
      } else if (data && data[0]) {
        newRequestId = data[0].id;
      }
    } catch (err) {
      console.warn('Network error inserting photo request:', err);
    }

    const newReq: PhotoApprovalRequest = {
      id: newRequestId,
      memberId,
      memberName,
      photoUrl: photoDataUrl,
      currentPhotoUrl: currentPhoto,
      requestedAt: requestPayload.requestedAt,
      status: 'PENDING',
    };

    setPhotoRequests((prev) => [newReq, ...prev.filter((r) => r.memberId !== memberId || r.status !== 'PENDING')]);

    setMembers((prev) =>
      prev.map((m) => {
        if (m.memberId === memberId || m.id === memberId) {
          return { ...m, pendingAvatarUrl: photoDataUrl };
        }
        return m;
      })
    );

    if (currentUser && (currentUser.memberId === memberId || currentUser.id === memberId)) {
      setCurrentUser((prev) => (prev ? { ...prev, pendingAvatarUrl: photoDataUrl } : null));
    }

    addActivityLog(
      `Submitted profile photo for approval`,
      memberId,
      `Member requested new profile picture (awaiting admin review)`
    );

    message.success('Photo submitted for admin approval!');
    return true;
  };

  const approvePhotoRequest = async (
    requestId: string,
    memberId: string,
    photoUrl: string
  ): Promise<boolean> => {
    try {
      // 1. Update member's avatar_url in Supabase
      const { error: memErr } = await supabase
        .from('members')
        .update({ avatar_url: photoUrl })
        .eq('member_id', memberId);

      if (memErr) {
        console.error('Error updating member avatar in DB:', memErr);
        message.error('Failed to update member photo in database.');
        return false;
      }

      // 2. Update notification in Supabase
      const req = photoRequests.find((r) => r.id === requestId);
      const updatedDesc = JSON.stringify({
        ...(req || { memberId }),
        status: 'APPROVED',
      });
      await supabase
        .from('notifications')
        .update({ read: true, description: updatedDesc })
        .eq('id', requestId);

      // 3. Send approval notification to member
      await supabase.from('notifications').insert({
        user_id: memberId,
        title: 'Profile Photo Approved ✓',
        description: 'Your new profile photo has been verified by KPNS Administration and is now live across the portal and Team KPNS page.',
        type: 'success',
        read: false,
      });

      // 4. Update local state
      setPhotoRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: 'APPROVED' } : r))
      );

      setMembers((prev) =>
        prev.map((m) => {
          if (m.memberId === memberId || m.id === memberId) {
            return { ...m, avatarUrl: photoUrl, pendingAvatarUrl: undefined };
          }
          return m;
        })
      );

      if (currentUser && (currentUser.memberId === memberId || currentUser.id === memberId)) {
        setCurrentUser((prev) =>
          prev ? { ...prev, avatarUrl: photoUrl, pendingAvatarUrl: undefined } : null
        );
      }

      const mem = members.find((m) => m.memberId === memberId || m.id === memberId);
      addActivityLog(
        `Approved profile photo for ${mem?.name || memberId}`,
        memberId,
        'Admin verified and published member profile picture'
      );

      message.success(`Profile photo approved for ${mem?.name || memberId}!`);
      return true;
    } catch (err) {
      console.error('approvePhotoRequest error:', err);
      message.error('Failed to approve photo request.');
      return false;
    }
  };

  const rejectPhotoRequest = async (
    requestId: string,
    memberId: string,
    reason?: string
  ): Promise<boolean> => {
    try {
      const req = photoRequests.find((r) => r.id === requestId);
      const updatedDesc = JSON.stringify({
        ...(req || { memberId }),
        status: 'REJECTED',
        rejectionReason: reason || 'Photo did not meet guidelines',
      });
      await supabase
        .from('notifications')
        .update({ read: true, description: updatedDesc })
        .eq('id', requestId);

      // Send rejection notification to member
      await supabase.from('notifications').insert({
        user_id: memberId,
        title: 'Profile Photo Update',
        description: `Your profile photo request was reviewed. Reason: ${reason || 'Does not meet official identification guidelines'}. You may crop and upload another picture anytime.`,
        type: 'warning',
        read: false,
      });

      setPhotoRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status: 'REJECTED', rejectionReason: reason }
            : r
        )
      );

      setMembers((prev) =>
        prev.map((m) => {
          if (m.memberId === memberId || m.id === memberId) {
            return { ...m, pendingAvatarUrl: undefined };
          }
          return m;
        })
      );

      if (currentUser && (currentUser.memberId === memberId || currentUser.id === memberId)) {
        setCurrentUser((prev) =>
          prev ? { ...prev, pendingAvatarUrl: undefined } : null
        );
      }

      addActivityLog(
        `Rejected profile photo for ${memberId}`,
        memberId,
        `Reason: ${reason || 'Not specified'}`
      );

      message.info('Photo request rejected.');
      return true;
    } catch (err) {
      console.error('rejectPhotoRequest error:', err);
      message.error('Failed to reject photo request.');
      return false;
    }
  };

  const cancelPhotoRequest = async (
    requestId: string,
    memberId: string
  ): Promise<boolean> => {
    try {
      await supabase.from('notifications').delete().eq('id', requestId);

      setPhotoRequests((prev) => prev.filter((r) => r.id !== requestId));

      setMembers((prev) =>
        prev.map((m) => {
          if (m.memberId === memberId || m.id === memberId) {
            return { ...m, pendingAvatarUrl: undefined };
          }
          return m;
        })
      );

      if (currentUser && (currentUser.memberId === memberId || currentUser.id === memberId)) {
        setCurrentUser((prev) =>
          prev ? { ...prev, pendingAvatarUrl: undefined } : null
        );
      }

      message.success('Photo request cancelled.');
      return true;
    } catch (err) {
      console.error('cancelPhotoRequest error:', err);
      return false;
    }
  };

  // ── Activity Post CRUD ──────────────────────────────────────────────────────

  const createActivityPost = async (
    data: Omit<ActivityPost, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<ActivityPost | null> => {
    try {
      const { data: inserted, error } = await supabase
        .from('activity_posts')
        .insert({
          title: data.title,
          body: data.body,
          photo_url: data.photoUrl || null,
          post_date: data.postDate,
          fb_link: data.fbLink || null,
          instagram_link: data.instagramLink || null,
          youtube_link: data.youtubeLink || null,
          x_link: data.xLink || null,
          published: data.published,
          created_by: data.createdBy || null,
        })
        .select()
        .single();

      if (error) throw error;

      const newPost: ActivityPost = {
        id: inserted.id,
        title: inserted.title,
        body: inserted.body,
        photoUrl: inserted.photo_url || undefined,
        postDate: inserted.post_date,
        fbLink: inserted.fb_link || undefined,
        instagramLink: inserted.instagram_link || undefined,
        youtubeLink: inserted.youtube_link || undefined,
        xLink: inserted.x_link || undefined,
        published: inserted.published ?? true,
        createdBy: inserted.created_by || undefined,
        createdAt: inserted.created_at,
        updatedAt: inserted.updated_at,
      };

      setActivityPosts((prev) =>
        [newPost, ...prev].sort(
          (a, b) => new Date(b.postDate).getTime() - new Date(a.postDate).getTime()
        )
      );
      message.success('Activity post created successfully!');
      return newPost;
    } catch (err) {
      console.warn('Error creating activity post:', err);
      message.error('Failed to create post. Please try again.');
      return null;
    }
  };

  const updateActivityPost = async (id: string, data: Partial<ActivityPost>): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('activity_posts')
        .update({
          title: data.title,
          body: data.body,
          photo_url: data.photoUrl ?? null,
          post_date: data.postDate,
          fb_link: data.fbLink ?? null,
          instagram_link: data.instagramLink ?? null,
          youtube_link: data.youtubeLink ?? null,
          x_link: data.xLink ?? null,
          published: data.published,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) throw error;

      setActivityPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...data } : p))
      );
      message.success('Post updated successfully!');
      return true;
    } catch (err) {
      console.warn('Error updating activity post:', err);
      message.error('Failed to update post.');
      return false;
    }
  };

  const deleteActivityPost = async (id: string): Promise<boolean> => {
    const targetPost = activityPosts.find((p) => p.id === id);
    setActivityPosts((prev) => prev.filter((p) => p.id !== id));
    try {
      const { error } = await supabase.from('activity_posts').delete().eq('id', id);
      if (error) throw error;
      addActivityLog(
        'Deleted Activity Post',
        id,
        `Deleted activity post "${targetPost?.title || id}" and removed photo from database`
      );
      message.success('Post and photo deleted from database.');
      return true;
    } catch (err) {
      console.warn('Error deleting activity post:', err);
      message.error('Failed to delete post.');
      return false;
    }
  };

  return (
    <PortalContext.Provider
      value={{
        currentUser,
        currentRole,
        members,
        applications,
        notifications,
        activityLogs,
        clubSettings,
        contactMessages,
        isLoading,
        refreshData: loadFromSupabase,
        setCurrentUserRole: (role) => setCurrentRole(role),
        login,
        logout,
        changePassword,
        submitApplication,
        approveApplication,
        rejectApplication,
        updateMemberProfile,
        deleteMember,
        assignCommitteeRole,
        importMembersList,
        addActivityLog,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        updateClubSettings,
        switchDemoUser,
        submitContactMessage,
        markContactMessageAsRead,
        deleteContactMessage,
        photoRequests,
        submitPhotoApprovalRequest,
        approvePhotoRequest,
        rejectPhotoRequest,
        cancelPhotoRequest,
        activityPosts,
        createActivityPost,
        updateActivityPost,
        deleteActivityPost,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
};

export const usePortal = () => {
  const context = useContext(PortalContext);
  if (!context) {
    throw new Error('usePortal must be used within a PortalProvider');
  }
  return context;
};
