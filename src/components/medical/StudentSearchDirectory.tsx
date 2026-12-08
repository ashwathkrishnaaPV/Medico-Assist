import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, User, Stethoscope, Pill, Plus, Activity } from 'lucide-react';
import { healthStore } from '../../services/healthStore';
import { authService } from '../../services/authService';
import { StudentProfileData, MedicalVisit, Prescription } from '../../types';
import { VitalsChart } from '../common/VitalsChart';
import { DEPARTMENTS } from '../../constants/departments';

interface StudentSearchDirectoryProps {
  onNavigate: (tab: string) => void;
}

export const StudentSearchDirectory: React.FC<StudentSearchDirectoryProps> = ({ onNavigate }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => healthStore.getActiveDoctorPatientId() || '');
  const [profiles, setProfiles] = useState<StudentProfileData[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<StudentProfileData | undefined>();
  
  // Clinical Dossier States
  const [visits, setVisits] = useState<MedicalVisit[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  // Quick Vitals Checkup Modal State
  const [isQuickVitalsOpen, setIsQuickVitalsOpen] = useState(false);
  const [quickHrBpm, setQuickHrBpm] = useState<number>(72);
  const [quickSpo2, setQuickSpo2] = useState<number>(99);
  const [quickBpSys, setQuickBpSys] = useState<number>(120);
  const [quickBpDia, setQuickBpDia] = useState<number>(80);
  const [quickTempF, setQuickTempF] = useState<number>(98.6);
  const [quickNotes, setQuickNotes] = useState('');
  const [isSavingVitals, setIsSavingVitals] = useState(false);

  // Add Student Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCreatingStudent, setIsCreatingStudent] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [newStudentPassword, setNewStudentPassword] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [newDepartment, setNewDepartment] = useState(DEPARTMENTS[0]);
  const [newGender, setNewGender] = useState<'Male' | 'Female'>('Male');
  const [newPhone] = useState('+1 (555) 000-0000');
  const [newBloodGroup, setNewBloodGroup] = useState('O+');
  const [walkInCredentials, setWalkInCredentials] = useState<{ studentId: string; email: string; tempPassword: string } | null>(null);

  useEffect(() => {
    const load = () => {
      const all = healthStore.getAllStudentProfiles();
      setProfiles(all);
      
      const activeId = healthStore.getActiveDoctorPatientId();
      const targetId = activeId || selectedStudentId;

      if (targetId) {
        setSelectedStudentId(targetId);
        const found = healthStore.getStudentProfile(targetId);
        setSelectedProfile(found);
        setVisits(healthStore.getVisitsForStudent(targetId));
        setPrescriptions(healthStore.getPrescriptionsForStudent(targetId));
      } else {
        setSelectedProfile(undefined);
        setVisits([]);
        setPrescriptions([]);
      }
    };

    load();
    const unsub = healthStore.subscribe(load);
    return () => unsub();
  }, [selectedStudentId]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim() || isCreatingStudent) return;

    setCreateError(null);
    setWalkInCredentials(null);
    setIsCreatingStudent(true);
    const generatedId = newStudentId.trim() || `STU${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      // Create Student User account (with login credentials / temp password) or Walk-In StudentProfile
      const { profile, tempPassword, loginEmail } = await healthStore.createStudentAccountAndProfile({
        studentId: generatedId,
        name: newStudentName.trim(),
        email: newStudentEmail.trim() || undefined,
        password: newStudentPassword || undefined,
        gender: newGender,
        department: newDepartment,
        bloodGroup: newBloodGroup,
        phone: newPhone
      });

      setSelectedStudentId(profile.studentId);
      healthStore.setActiveDoctorPatientId(profile.studentId);
      if (tempPassword && loginEmail) {
        setWalkInCredentials({ studentId: profile.studentId, email: loginEmail, tempPassword });
      }
      setIsAddModalOpen(false);
      setNewStudentName('');
      setNewStudentEmail('');
      setNewStudentPassword('');
      setNewStudentId('');
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Failed to register student record.');
    } finally {
      setIsCreatingStudent(false);
    }
  };

  const handleQuickVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfile) return;

    setIsSavingVitals(true);
    const doctorName = authService.getCurrentUser()?.name || 'Campus Physician';
    const heightCm = selectedProfile.heightCm || 0;
    const weightKg = selectedProfile.weightKg || 0;
    const bmi = selectedProfile.bmi || (heightCm > 0 && weightKg > 0
      ? parseFloat((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1))
      : 0);

    try {
      await healthStore.addMedicalVisit({
        studentId: selectedProfile.studentId,
        studentName: selectedProfile.name,
        visitType: 'Consultation',
        visitDate: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        doctorName,
        chiefComplaint: 'Quick Vitals Checkup',
        diagnosis: 'Routine Vitals Check',
        clinicalNotes: quickNotes.trim() || 'Quick vitals checkup recorded in directory.',
        vitals: {
          temperatureF: quickTempF,
          bloodPressureSys: quickBpSys,
          bloodPressureDia: quickBpDia,
          heartRateBpm: quickHrBpm,
          spo2Percent: quickSpo2,
          heightCm,
          weightKg,
          bmi,
          recordedAt: new Date().toLocaleString(),
          recordedBy: doctorName,
        },
        monitoringPlanActive: false,
        status: 'Completed',
      });

      setIsQuickVitalsOpen(false);
      setQuickNotes('');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save vitals checkup.');
    } finally {
      setIsSavingVitals(false);
    }
  };

  const filteredProfiles = profiles.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.studentId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ((p as any).registerNumber && (p as any).registerNumber.includes(searchTerm)) ||
    (p.email && p.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (p.phone && p.phone.includes(searchTerm)) ||
    p.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 theme-medical animate-fade-in pb-12">
      
      {/* Search Header Bar */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Search className="w-6 h-6 text-sky-600" /> Student Directory & Clinical Dossier
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Select or search a student to inspect complete medical history, vitals charts, prescriptions, and daily check logs.
            </p>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-sky-600/20 shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add New Student Profile
          </button>
        </div>

        {walkInCredentials && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="font-bold text-emerald-800 dark:text-emerald-300">Walk-In Student Login Created ({walkInCredentials.studentId}):</span>{' '}
              <span className="font-mono text-slate-800 dark:text-slate-200">
                Email: <strong>{walkInCredentials.email}</strong> · Temp Password: <strong>{walkInCredentials.tempPassword}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setWalkInCredentials(null)}
              className="text-emerald-700 dark:text-emerald-300 font-bold hover:underline cursor-pointer self-start sm:self-center"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            placeholder="Search by student name, ID (e.g. STU1023), or department..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Directory Layout */}
      {profiles.length === 0 ? (
        <div className="p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <User className="w-12 h-12 mx-auto text-sky-500" />
          <h3 className="font-bold text-slate-700 dark:text-slate-200 text-base">No Student Profiles in Database</h3>
          <p className="text-xs max-w-md mx-auto">
            Your database currently has 0 registered student profiles. Click <strong>"Add New Student Profile"</strong> above or register via Create Account.
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-sky-600 text-white font-bold text-xs shadow-sm hover:bg-sky-700 transition-all"
          >
            Create First Student Profile
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column: Student List Selection */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="font-bold text-xs text-slate-500 uppercase tracking-wider px-1">
              Registered Students ({filteredProfiles.length})
            </h3>

            <div className="space-y-2 max-h-[650px] overflow-y-auto pr-1">
              {filteredProfiles.map(p => (
                <div
                  key={p.studentId}
                  onClick={() => {
                    setSelectedStudentId(p.studentId);
                    healthStore.setActiveDoctorPatientId(p.studentId);
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    selectedStudentId === p.studentId
                      ? 'bg-sky-900/40 border-sky-500 text-slate-900 dark:text-white shadow-md'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{p.studentId} · {p.department}</div>
                    </div>
                    {p.bloodGroup ? (
                      <span className="px-2 py-0.5 rounded-md bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 font-extrabold text-[10px] border border-sky-200 dark:border-sky-800">
                        {p.bloodGroup}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 italic">Pending</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Selected Student Dossier */}
          {selectedProfile ? (
            <div className="lg:col-span-8 space-y-6">
              
              {/* Profile Card Header */}
              <div className="card-clinical p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedProfile.name}</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{selectedProfile.studentId} · {selectedProfile.department} · {selectedProfile.year}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const latest = visits[0]?.vitals;
                        setQuickHrBpm(latest?.heartRateBpm || 72);
                        setQuickSpo2(latest?.spo2Percent || 99);
                        setQuickBpSys(latest?.bloodPressureSys || 120);
                        setQuickBpDia(latest?.bloodPressureDia || 80);
                        setQuickTempF(latest?.temperatureF || 98.6);
                        setIsQuickVitalsOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Activity className="w-3.5 h-3.5" /> Quick Vitals
                    </button>
                    <button
                      onClick={() => {
                        if (selectedProfile) {
                          healthStore.setActiveDoctorPatientId(selectedProfile.studentId);
                        }
                        onNavigate('medical-new-visit');
                      }}
                      className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs shadow-md shadow-sky-600/20 transition-all cursor-pointer"
                    >
                      + New Clinical Visit
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Height & Weight</span>
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">
                      {selectedProfile.heightCm > 0 ? `${selectedProfile.heightCm} cm` : '—'} / {selectedProfile.weightKg > 0 ? `${selectedProfile.weightKg} kg` : '—'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">BMI Score</span>
                    <span className="font-extrabold text-sky-600 dark:text-sky-400">
                      {selectedProfile.bmi > 0 ? selectedProfile.bmi : '—'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Blood Group</span>
                    <span className="font-extrabold text-rose-600 dark:text-rose-400">{selectedProfile.bloodGroup || '—'}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Latest Pulse</span>
                    <span className="font-extrabold text-rose-600 dark:text-rose-400">
                      {visits[0]?.vitals?.heartRateBpm ? `${visits[0].vitals.heartRateBpm} bpm` : '—'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Latest SpO2</span>
                    <span className="font-extrabold text-sky-600 dark:text-sky-400">
                      {visits[0]?.vitals?.spo2Percent ? `${visits[0].vitals.spo2Percent}%` : '—'}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Emergency Phone</span>
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">{selectedProfile.emergencyContact?.phone || '—'}</span>
                  </div>
                </div>
              </div>

              {/* Vitals History Chart */}
              {visits.length > 0 && (
                <VitalsChart vitalsHistory={visits.map(v => v.vitals)} />
              )}

              {/* Clinical Visits Timeline */}
              <div className="card-clinical p-6 space-y-4">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-sky-600 dark:text-sky-400" /> Historical Consultations ({visits.length})
                </h3>

                {visits.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No medical visits logged yet for this student.</p>
                ) : (
                  <div className="space-y-3">
                    {visits.map(v => (
                      <div key={v.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-sky-600 dark:text-sky-400">{v.diagnosis}</span>
                          <span className="text-slate-400">{v.visitDate}</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300"><strong>Chief Complaint:</strong> {v.chiefComplaint}</p>
                        <p className="text-slate-500 dark:text-slate-400 italic"><strong>Clinical Notes:</strong> {v.clinicalNotes}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Active Prescriptions */}
              <div className="card-clinical p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <Pill className="w-4 h-4 text-purple-600 dark:text-purple-400" /> Prescriptions ({prescriptions.length})
                  </h3>
                  <button
                    onClick={() => {
                      if (selectedProfile) {
                        healthStore.setActiveDoctorPatientId(selectedProfile.studentId);
                      }
                      onNavigate('medical-prescriptions');
                    }}
                    className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    Manage Prescriptions →
                  </button>
                </div>

                {prescriptions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No prescriptions recorded for this student.</p>
                ) : (
                  prescriptions.map(rx => (
                    <div key={rx.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-900 dark:text-white">Rx #{rx.id} — Status: {rx.status} (v{rx.currentVersion.version})</span>
                        <span className="text-purple-600 dark:text-purple-400 font-normal">{rx.createdAt}</span>
                      </div>
                      <div className="space-y-1">
                        {rx.currentVersion.items.map((item, idx) => (
                          <div key={idx} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                            <span className="font-bold text-slate-900 dark:text-white">{item.medicineName}</span> ({item.dosage}) — {item.frequency} for {item.durationDays} days
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>
          ) : (
            <div className="lg:col-span-8 card-clinical p-12 text-center text-slate-400 space-y-3 flex flex-col items-center justify-center min-h-[350px]">
              <User className="w-12 h-12 text-sky-400 opacity-60" />
              <h3 className="font-bold text-slate-700 dark:text-slate-200 text-base">No Student Selected</h3>
              <p className="text-xs max-w-sm">Select any student from the directory on the left to inspect clinical history, vitals charts, and prescriptions.</p>
            </div>
          )}

        </div>
      )}

      {/* Quick Vitals Checkup Modal */}
      {isQuickVitalsOpen && selectedProfile && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 text-xs shadow-2xl">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" /> Quick Vitals Checkup
              </h3>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedProfile.name} ({selectedProfile.studentId})
              </p>
            </div>

            <form onSubmit={handleQuickVitals} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Pulse (bpm) *</label>
                  <input
                    type="number"
                    min={30}
                    max={220}
                    required
                    value={quickHrBpm || ''}
                    onChange={e => setQuickHrBpm(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Oxygen / SpO2 (%) *</label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    required
                    value={quickSpo2 || ''}
                    onChange={e => setQuickSpo2(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">BP Sys</label>
                  <input
                    type="number"
                    min={60}
                    max={250}
                    value={quickBpSys || ''}
                    onChange={e => setQuickBpSys(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">BP Dia</label>
                  <input
                    type="number"
                    min={40}
                    max={150}
                    value={quickBpDia || ''}
                    onChange={e => setQuickBpDia(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Temp (°F)</label>
                  <input
                    type="number"
                    step="0.1"
                    min={90}
                    max={110}
                    value={quickTempF || ''}
                    onChange={e => setQuickTempF(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Checkup Note (optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Routine checkup, felt dizzy after sports"
                  value={quickNotes}
                  onChange={e => setQuickNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsQuickVitalsOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingVitals}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold transition-all shadow-sm"
                >
                  {isSavingVitals ? 'Saving...' : 'Save Vitals'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {isAddModalOpen && createPortal(
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 text-xs shadow-2xl">
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Add New Student Profile</h3>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                {createError}
              </div>
            )}

            <form onSubmit={handleAddStudent} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={newStudentName}
                    onChange={e => setNewStudentName(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email <span className="font-normal text-slate-400">(optional for walk-in)</span>
                  </label>
                  <input
                    type="email"
                    placeholder="Leave blank for walk-in"
                    value={newStudentEmail}
                    onChange={e => setNewStudentEmail(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Student Login Password <span className="font-normal text-slate-400">(blank = auto-generate temp password)</span>
                </label>
                <input
                  type="password"
                  minLength={8}
                  placeholder="Leave blank to auto-generate (or min 8 chars)"
                  value={newStudentPassword}
                  onChange={e => setNewStudentPassword(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Student ID</label>
                  <input
                    type="text"
                    placeholder="Auto-assigned"
                    value={newStudentId}
                    onChange={e => setNewStudentId(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Department</label>
                  <select
                    value={newDepartment}
                    onChange={e => setNewDepartment(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                  >
                    {DEPARTMENTS.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Gender</label>
                  <select
                    value={newGender}
                    onChange={e => setNewGender(e.target.value as 'Male' | 'Female')}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Blood Group</label>
                  <select
                    value={newBloodGroup}
                    onChange={e => setNewBloodGroup(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="O+">O Positive (O+)</option>
                    <option value="O-">O Negative (O-)</option>
                    <option value="A+">A Positive (A+)</option>
                    <option value="A-">A Negative (A-)</option>
                    <option value="B+">B Positive (B+)</option>
                    <option value="B-">B Negative (B-)</option>
                    <option value="AB+">AB Positive (AB+)</option>
                    <option value="AB-">AB Negative (AB-)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setCreateError(null); }}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingStudent}
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {isCreatingStudent ? 'Creating…' : 'Create Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};
