import React, { useState, useEffect } from 'react';
import { 
  X, 
  UserCheck, 
  Plus, 
  Trash2, 
  Save, 
  Key, 
  User, 
  Loader2, 
  AlertCircle,
  Briefcase,
  Unlock,
  ShieldAlert,
  Eye,
  EyeOff
} from 'lucide-react';
import { dbClient } from '@/lib/sqlite-client';
import CustomSelect from './CustomSelect';

interface ManageTeachersModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTeacherName: string;
  teachers: string[];
  sessionToken: string;
  currentAdminTeacherName: string;
  onTeacherUpdated: (updatedActiveName?: string) => void;
}

interface TeacherProfile {
  username: string;
  teacher_name: string;
  role: string;
}

export default function ManageTeachersModal({
  isOpen,
  onClose,
  activeTeacherName,
  teachers,
  sessionToken,
  currentAdminTeacherName,
  onTeacherUpdated,
}: ManageTeachersModalProps) {
  // Navigation states
  const [selectedTeacher, setSelectedTeacher] = useState(activeTeacherName);
  const [teacherProfiles, setTeacherProfiles] = useState<Record<string, TeacherProfile>>({});

  // Input states for editing selected teacher
  const [editName, setEditName] = useState(selectedTeacher);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editConfirmPassword, setEditConfirmPassword] = useState('');
  const [editRole, setEditRole] = useState<'admin' | 'user'>('user');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [showEditConfirmPassword, setShowEditConfirmPassword] = useState(false);
  
  // Add new teacher states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherUsername, setNewTeacherUsername] = useState('');
  const [newTeacherRole, setNewTeacherRole] = useState<'admin' | 'user'>('user');
  const [newTeacherPassword, setNewTeacherPassword] = useState('123456');
  const [newTeacherConfirmPassword, setNewTeacherConfirmPassword] = useState('123456');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showNewConfirmPassword, setShowNewConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);

  // 1. Fetch teacher profiles helper
  const fetchProfiles = async () => {
    setLoading(true);
    setError('');
    try {
      const { data, error: dbError } = await dbClient
        .from('profiles')
        .select('*');
        
      if (!dbError && data) {
        const profileMap: Record<string, TeacherProfile> = {};
        data.forEach((p: any) => {
          const uName = p.user_name || p.teacher_name;
          if (uName) profileMap[uName] = { ...p, teacher_name: uName, user_name: uName };
        });
        setTeacherProfiles(profileMap);
      } else if (dbError) {
        throw dbError;
      }
    } catch (err: any) {
      setError('Không thể tải hồ sơ tài khoản: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchProfiles();
    }
  }, [isOpen]);

  // 2. Sync inputs when selected teacher changes (No network calls, pure local state updates)
  useEffect(() => {
    const p = teacherProfiles[selectedTeacher];
    if (p) {
      setEditName(p.teacher_name);
      setEditUsername(p.username);
      setEditRole(p.role === 'admin' ? 'admin' : 'user');
    } else {
      setEditName(selectedTeacher);
      setEditUsername('');
      setEditRole('user');
    }
    setEditPassword('');
    setError('');
    setSuccess('');
  }, [selectedTeacher, teacherProfiles]);

  if (!isOpen) return null;

  const handleSelectTeacher = (name: string) => {
    setSelectedTeacher(name);
  };

  // 3. Save Teacher Updates (Name, Username, Password, Role)
  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      setError('Vui lòng nhập tên giáo viên.');
      return;
    }
    if (!editUsername.trim()) {
      setError('Vui lòng nhập tên đăng nhập.');
      return;
    }
    if (editPassword && editPassword.length < 6) {
      setError('Mật khẩu mới phải từ 6 ký tự trở lên.');
      return;
    }
    if (editPassword && editPassword !== editConfirmPassword) {
      setError('Mật khẩu mới và xác nhận mật khẩu không trùng khớp!');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/teachers', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          oldName: selectedTeacher,
          newName: editName.trim(),
          newUsername: editUsername.trim().toLowerCase(),
          newPassword: editPassword.trim() || undefined,
          newRole: editRole,
        }),
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Cập nhật thất bại.');
      }

      setSuccess('Cập nhật thông tin tài khoản thành công!');
      setEditPassword('');
      setEditConfirmPassword('');
      
      // Update local profiles list cache
      const updatedProfile = {
        username: editUsername.trim().toLowerCase(),
        teacher_name: editName.trim(),
        role: editRole
      };
      
      setTeacherProfiles(prev => {
        const next = { ...prev };
        delete next[selectedTeacher];
        next[editName.trim()] = updatedProfile;
        return next;
      });

      setSelectedTeacher(editName.trim());
      onTeacherUpdated(selectedTeacher === activeTeacherName ? editName.trim() : undefined);
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 4. Add New Teacher Account
  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeacherName.trim()) {
      setError('Vui lòng nhập tên tài khoản.');
      return;
    }
    if (teachers.includes(newTeacherName.trim())) {
      setError('Giáo viên này đã tồn tại!');
      return;
    }
    if (newTeacherPassword.length < 6) {
      setError('Mật khẩu phải từ 6 ký tự trở lên.');
      return;
    }
    if (newTeacherPassword !== newTeacherConfirmPassword) {
      setError('Mật khẩu và xác nhận mật khẩu không trùng khớp!');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch('/api/teachers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          name: newTeacherName.trim(),
          username: newTeacherUsername.trim() || undefined,
          role: newTeacherRole,
          password: newTeacherPassword.trim(),
        }),
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Tạo tài khoản thất bại.');
      }

      setSuccess(`Đã tạo tài khoản "${newTeacherName.trim()}" thành công!`);
      
      const createdUsername = resData.user?.username || newTeacherUsername.trim() || newTeacherName.trim().toLowerCase().replace(/\s+/g, '');
      const newProf = {
        username: createdUsername,
        teacher_name: newTeacherName.trim(),
        role: newTeacherRole
      };

      setTeacherProfiles(prev => ({
        ...prev,
        [newTeacherName.trim()]: newProf
      }));

      setNewTeacherName('');
      setNewTeacherUsername('');
      setNewTeacherPassword('123456');
      setNewTeacherConfirmPassword('123456');
      setShowAddForm(false);
      
      onTeacherUpdated(newTeacherName.trim());
      setSelectedTeacher(newTeacherName.trim());
      await fetchProfiles();
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 5. Execute Delete Teacher Account
  const executeDeleteTeacher = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    setShowDeleteConfirmModal(false);

    try {
      const response = await fetch('/api/teachers', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ name: selectedTeacher }),
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Xóa giáo viên thất bại.');
      }

      setSuccess(`Đã xóa giáo viên "${selectedTeacher}" thành công.`);
      
      // Remove from cache
      setTeacherProfiles(prev => {
        const next = { ...prev };
        delete next[selectedTeacher];
        return next;
      });

      const remaining = teachers.filter((t) => t !== selectedTeacher);
      const nextSelect = remaining[0] || '';
      setSelectedTeacher(nextSelect);
      onTeacherUpdated(nextSelect);
      await fetchProfiles();
      setTimeout(() => setSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTeacher = () => {
    if (teachers.length <= 1) {
      setError('Cần giữ lại ít nhất 1 giáo viên!');
      return;
    }
    if (selectedTeacher === 'Admin' || selectedTeacher === 'admin') {
      setError('Không thể xóa tài khoản Admin hệ thống.');
      return;
    }
    setShowDeleteConfirmModal(true);
  };

  return (
    <div 
      className="fixed inset-0 bg-black/85 z-[100] flex items-center justify-center p-4 overflow-hidden pointer-events-auto select-none animate-mac-backdrop"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Custom Delete Confirmation Modal */}
      {showDeleteConfirmModal && (
        <div className="fixed inset-0 bg-black/85 z-[120] flex items-center justify-center p-4 animate-mac-backdrop">
          <div className="bg-white dark:bg-[#111216] border border-zinc-200 dark:border-white/[0.22] rounded-2xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 text-left animate-mac-modal text-zinc-900 dark:text-zinc-100">
            <div className="flex items-center gap-2 text-rose-400 font-semibold text-base">
              <Trash2 className="h-5 w-5 shrink-0" />
              <span>Xóa giáo viên</span>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Xóa <strong className="text-zinc-900 dark:text-white">{selectedTeacher}</strong> sẽ xóa toàn bộ lịch dạy và tài khoản đăng nhập vĩnh viễn.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setShowDeleteConfirmModal(false)}
                className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.1] text-zinc-700 dark:text-zinc-300 text-xs font-medium rounded-xl cursor-pointer transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={executeDeleteTeacher}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
      <div 
        className="bg-white dark:bg-[#111216] text-zinc-900 dark:text-zinc-100 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border border-zinc-200 dark:border-white/[0.22] flex flex-col max-h-[85vh] pointer-events-auto animate-mac-modal"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center bg-white dark:bg-[#111216] border-b border-zinc-200 dark:border-white/[0.15] shrink-0">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-indigo-400" />
            Hồ sơ giáo viên
          </h2>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-zinc-100 dark:hover:bg-white/[0.06] rounded-lg text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Alerts and errors */}
        {error && (
          <div className="mx-6 mb-2 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="mx-6 mb-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-xs font-medium">
            {success}
          </div>
        )}

        {/* Modal Main Content Box */}
        <div className="flex-grow overflow-y-auto flex flex-col md:flex-row divide-y md:divide-y-0 md:divide-x divide-zinc-200 dark:divide-white/[0.14]">
          
          {/* Left Column: Teachers List */}
          <div className="w-full md:w-1/3 p-4 flex flex-col gap-3 min-h-[220px] md:min-h-0 bg-zinc-50 dark:bg-[#0d0e12] shrink-0">
            <div className="flex justify-between items-center select-none shrink-0">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Danh sách ({teachers.length})
              </span>
              <button
                onClick={() => {
                  setShowAddForm(!showAddForm);
                  setError('');
                  setSuccess('');
                }}
                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tạo mới
              </button>
            </div>

            <div className="flex-grow overflow-y-auto space-y-1 pr-1 custom-scrollbar">
              {teachers.map((name) => {
                const profile = teacherProfiles[name];
                const isActive = name === selectedTeacher;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => handleSelectTeacher(name)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 border border-zinc-200/80 dark:border-transparent dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                    }`}
                  >
                    <span className="truncate">{name}</span>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                      isActive 
                        ? 'bg-white/20 text-white' 
                        : profile?.role === 'admin'
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-zinc-200/70 text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-400'
                    }`}>
                      {profile?.role === 'admin' ? 'Admin' : 'User'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Edit Profile / Add Profile form panel */}
          <div className="flex-grow p-6">
            {showAddForm ? (
              /* Sub-View: Add New Teacher Account Form */
              <form onSubmit={handleAddTeacher} className="space-y-4 animate-fade-in text-left">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-sm text-zinc-900 dark:text-white flex items-center gap-1.5">
                    <User className="h-4 w-4 text-indigo-400" />
                    Tạo tài khoản mới
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="newNameInput" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium">
                    Họ & Tên *
                  </label>
                  <input
                    id="newNameInput"
                    type="text"
                    required
                    value={newTeacherName}
                    onChange={(e) => setNewTeacherName(e.target.value)}
                    placeholder="VD: Nguyễn Văn A"
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="newUsernameInput" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium">
                    Tên đăng nhập / Email
                  </label>
                  <input
                    id="newUsernameInput"
                    type="text"
                    value={newTeacherUsername}
                    onChange={(e) => setNewTeacherUsername(e.target.value)}
                    placeholder="Để trống để tự tạo từ họ tên"
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="newRoleSelect" className="text-zinc-400 text-xs font-medium block">
                    Phân quyền *
                  </label>
                  <CustomSelect
                    value={newTeacherRole}
                    onChange={(val) => setNewTeacherRole(val as 'user' | 'admin')}
                    options={[
                      { value: 'user', label: 'User' },
                      { value: 'admin', label: 'Admin' }
                    ]}
                    placeholder="Chọn quyền"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="newPasswordInput" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium">
                    Mật khẩu *
                  </label>
                  <div className="relative">
                    <input
                      id="newPasswordInput"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      value={newTeacherPassword}
                      onChange={(e) => setNewTeacherPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full pl-3.5 pr-10 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
                      title={showNewPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="newConfirmPasswordInput" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium">
                    Xác nhận mật khẩu *
                  </label>
                  <div className="relative">
                    <input
                      id="newConfirmPasswordInput"
                      type={showNewConfirmPassword ? 'text' : 'password'}
                      required
                      value={newTeacherConfirmPassword}
                      onChange={(e) => setNewTeacherConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu..."
                      className="w-full pl-3.5 pr-10 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewConfirmPassword(!showNewConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
                      title={showNewConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showNewConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Tạo tài khoản
                </button>
              </form>
            ) : (
              /* Sub-View: Selected Teacher details & credentials editor */
              <form onSubmit={handleSaveTeacher} className="space-y-4 animate-fade-in text-left">
                <h3 className="font-semibold text-sm text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-indigo-400" />
                  Cấu hình tài khoản
                </h3>

                {/* Edit Username (Login username) */}
                <div className="space-y-1.5">
                  <label htmlFor="editUsernameInput" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium">
                    Tên đăng nhập / Email *
                  </label>
                  <input
                    id="editUsernameInput"
                    type="text"
                    required
                    disabled={selectedTeacher === 'Admin' || selectedTeacher === 'admin'}
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    placeholder="VD: nguyenvana..."
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm focus:outline-none focus:border-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-zinc-700 dark:text-zinc-200"
                  />
                  {(selectedTeacher === 'Admin' || selectedTeacher === 'admin') && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      Không thể đổi tên đăng nhập Admin hệ thống.
                    </div>
                  )}
                </div>

                {/* Edit Teacher Display Name */}
                <div className="space-y-1.5">
                  <label htmlFor="editNameInput" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium">
                    Tên hiển thị *
                  </label>
                  <input
                    id="editNameInput"
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Edit Role Select */}
                <div className="space-y-1.5">
                  <label htmlFor="editRoleSelect" className="text-zinc-600 dark:text-zinc-400 text-xs font-medium block">
                    Phân quyền *
                  </label>
                  <CustomSelect
                    value={editRole}
                    disabled={selectedTeacher === currentAdminTeacherName || selectedTeacher === 'Admin' || selectedTeacher === 'admin'}
                    onChange={(val) => setEditRole(val as 'admin' | 'user')}
                    options={[
                      { value: 'user', label: 'User' },
                      { value: 'admin', label: 'Admin' }
                    ]}
                    placeholder="Chọn quyền"
                  />
                </div>

                {/* Reset Password */}
                <div className="space-y-2.5 pt-2">
                  <h4 className="text-xs font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <Unlock className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                    Đặt lại mật khẩu (tùy chọn)
                  </h4>
                  
                  <div className="space-y-2">
                    <div className="relative">
                      <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                      <input
                        type={showEditPassword ? 'text' : 'password'}
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="Mật khẩu mới (tối thiểu 6 ký tự)..."
                        className="w-full pl-10 pr-10 py-2 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowEditPassword(!showEditPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
                        title={showEditPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {editPassword.length > 0 && (
                      <div className="relative animate-fade-in">
                        <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                        <input
                          type={showEditConfirmPassword ? 'text' : 'password'}
                          value={editConfirmPassword}
                          onChange={(e) => setEditConfirmPassword(e.target.value)}
                          placeholder="Xác nhận mật khẩu mới..."
                          className="w-full pl-10 pr-10 py-2 bg-zinc-50 dark:bg-[#09090b] border border-zinc-300 dark:border-white/[0.22] rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowEditConfirmPassword(!showEditConfirmPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
                          title={showEditConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {showEditConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer buttons row */}
                <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleDeleteTeacher}
                    disabled={loading || selectedTeacher === currentAdminTeacherName || selectedTeacher === 'Admin' || selectedTeacher === 'admin'}
                    className="px-3.5 py-2.5 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa tài khoản
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    Cập nhật hồ sơ
                  </button>
                </div>
              </form>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-zinc-50 dark:bg-[#0e0f13] border-t border-zinc-200 dark:border-white/[0.15] flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/[0.06] rounded-xl text-xs font-medium transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
