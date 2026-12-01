const { connectDB } = require('./db');
const { getModel } = require('./models/provider');

const TARGET_DOCTOR = 'Dr. Nivetha M.B.B.S';
const OLD_DOCTOR_REGEX = /\b(re+vathi|dr\.?\s*sarah\s*jenkins)\b/gi;

function replaceDoctorName(val) {
  if (!val || typeof val !== 'string') return val;
  return val.replace(OLD_DOCTOR_REGEX, TARGET_DOCTOR);
}

async function updateDoctorName() {
  await connectDB();
  console.log(`🔄 Removing Revathi/Reevathi and updating doctor references to "${TARGET_DOCTOR}"...`);

  const User = getModel('User');
  const Prescription = getModel('Prescription');
  const MedicalVisit = getModel('MedicalVisit');
  const CalendarEvent = getModel('CalendarEvent');
  const NutritionPlan = getModel('NutritionPlan');
  const MonitoringPlan = getModel('MonitoringPlan');
  const Notification = getModel('Notification');

  // 1. Remove any Revathi/Reevathi user accounts and ensure Nivetha has canonical name
  const removedUsers = await User.deleteMany({
    $or: [
      { email: /re+vathi/i },
      { name: /re+vathi/i }
    ]
  });
  console.log(`🗑️ Removed ${removedUsers.deletedCount || 0} Revathi/Reevathi user(s).`);

  await User.updateMany(
    { role: 'MEDICAL_STAFF', email: /nivetha/i },
    { $set: { name: TARGET_DOCTOR, title: 'Campus Physician (M.B.B.S)' } }
  );

  // 2. Update MedicalVisits
  const visits = await MedicalVisit.find({});
  let visitUpdated = 0;
  for (const v of visits) {
    let changed = false;
    if (OLD_DOCTOR_REGEX.test(v.doctorName || '')) {
      v.doctorName = TARGET_DOCTOR;
      changed = true;
    }
    if (v.vitals && OLD_DOCTOR_REGEX.test(v.vitals.recordedBy || '')) {
      v.vitals.recordedBy = TARGET_DOCTOR;
      changed = true;
    }
    if (changed) {
      await MedicalVisit.updateOne({ _id: v._id }, { $set: { doctorName: v.doctorName, vitals: v.vitals } });
      visitUpdated++;
    }
  }
  console.log(`✅ Updated ${visitUpdated} MedicalVisit record(s).`);

  // 3. Update Prescriptions
  const allRx = await Prescription.find({});
  let rxUpdated = 0;
  for (const rx of allRx) {
    let changed = false;
    if (OLD_DOCTOR_REGEX.test(rx.doctorName || '')) {
      rx.doctorName = TARGET_DOCTOR;
      changed = true;
    }
    if (rx.currentVersion && OLD_DOCTOR_REGEX.test(rx.currentVersion.createdByDoctor || '')) {
      rx.currentVersion.createdByDoctor = TARGET_DOCTOR;
      changed = true;
    }
    if (Array.isArray(rx.history)) {
      rx.history.forEach((h) => {
        if (OLD_DOCTOR_REGEX.test(h.createdByDoctor || '')) {
          h.createdByDoctor = TARGET_DOCTOR;
          changed = true;
        }
      });
    }
    if (changed) {
      await Prescription.updateOne(
        { _id: rx._id },
        { $set: { doctorName: rx.doctorName, currentVersion: rx.currentVersion, history: rx.history } }
      );
      rxUpdated++;
    }
  }
  console.log(`✅ Updated ${rxUpdated} Prescription record(s).`);

  // 4. Update NutritionPlans, MonitoringPlans, CalendarEvents, Notifications
  const nutRes = await NutritionPlan.updateMany(
    { approvedBy: /re+vathi|sarah\s*jenkins/i },
    { $set: { approvedBy: TARGET_DOCTOR } }
  );
  const monRes = await MonitoringPlan.updateMany(
    { createdBy: /re+vathi|sarah\s*jenkins/i },
    { $set: { createdBy: TARGET_DOCTOR } }
  );

  const events = await CalendarEvent.find({});
  let evUpdated = 0;
  for (const ev of events) {
    const newNotes = replaceDoctorName(ev.notes);
    const newTitle = replaceDoctorName(ev.title);
    if (newNotes !== ev.notes || newTitle !== ev.title) {
      await CalendarEvent.updateOne({ _id: ev._id }, { $set: { notes: newNotes, title: newTitle } });
      evUpdated++;
    }
  }

  const notifs = await Notification.find({});
  let notifUpdated = 0;
  for (const n of notifs) {
    const newMsg = replaceDoctorName(n.message);
    if (newMsg !== n.message) {
      await Notification.updateOne({ _id: n._id }, { $set: { message: newMsg } });
      notifUpdated++;
    }
  }

  console.log(`✅ Updated ${nutRes.modifiedCount || 0} NutritionPlan(s), ${monRes.modifiedCount || 0} MonitoringPlan(s), ${evUpdated} CalendarEvent(s), ${notifUpdated} Notification(s).`);
  console.log('🎉 Database cleanup complete!');
  process.exit(0);
}

updateDoctorName().catch((err) => {
  console.error('❌ Error updating doctor:', err);
  process.exit(1);
});
