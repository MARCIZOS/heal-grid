import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, Video, Clock } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import VideoConsultation from '../components/VideoConsultation';

interface Appointment {
  id: string;
  time: string;
  patient: string;
  type: 'Video' | 'Audio';
  status: 'upcoming' | 'completed' | 'cancelled';
  consultationId?: string;
}

const DoctorAppointments: React.FC = () => {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isVideoCallActive, setIsVideoCallActive] = useState(false);
  const [activePatient, setActivePatient] = useState<string | null>(null);
  const [activeConsultationId, setActiveConsultationId] = useState<string | null>(null);

  useEffect(() => {
    // In a real app, this would be an API call
    const today = new Date();
    const mockAppointments: Appointment[] = [
      { 
        id: '1',
        time: '09:00 AM', 
        patient: 'Rajesh Kumar', 
        type: 'Video', 
        status: 'upcoming',
        consultationId: 'cons-1'
      },
      { 
        id: '2',
        time: '10:30 AM', 
        patient: 'Priya Sharma', 
        type: 'Audio', 
        status: 'upcoming',
        consultationId: 'cons-2'
      },
      { 
        id: '3',
        time: '02:00 PM', 
        patient: 'Amit Singh', 
        type: 'Video', 
        status: 'completed',
        consultationId: 'cons-3'
      },
      { 
        id: '4',
        time: '03:30 PM', 
        patient: 'Sunita Patel', 
        type: 'Video', 
        status: 'upcoming',
        consultationId: 'cons-4'
      }
    ];
    setAppointments(mockAppointments);
  }, []);

  const startVideoCall = (patient: string, consultationId: string) => {
    setActivePatient(patient);
    setActiveConsultationId(consultationId);
    setIsVideoCallActive(true);
  };

  return (
    <DashboardLayout title={t('doctor.appointments')}>
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-gray-900 flex items-center">
              <Calendar className="h-6 w-6 text-teal-600 mr-2" />
              {t('doctor.todaysAppointments')}
            </h2>
            <div className="text-sm text-gray-500">
              <Clock className="h-4 w-4 inline mr-1" />
              {new Date().toLocaleDateString()}
            </div>
          </div>

          <div className="space-y-4">
            {appointments.map((appointment) => (
              <div 
                key={appointment.id}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
              >
                <div className="flex items-center space-x-4">
                  <div className="text-center">
                    <p className="text-sm font-medium text-gray-900">{appointment.time}</p>
                    <p className="text-xs text-gray-500">{appointment.type}</p>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{appointment.patient}</p>
                    <p className="text-sm text-gray-500">General Consultation</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <span 
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      appointment.status === 'completed' 
                        ? 'bg-green-100 text-green-800'
                        : appointment.status === 'cancelled'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {appointment.status}
                  </span>
                  {appointment.status === 'upcoming' && appointment.type === 'Video' && (
                    <button 
                      onClick={() => startVideoCall(appointment.patient, appointment.consultationId || '')}
                      className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors duration-200"
                      title="Start Video Call"
                    >
                      <Video className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Video Consultation Modal */}
      {isVideoCallActive && activePatient && (
        <VideoConsultation
          isOpen={isVideoCallActive}
          onClose={() => {
            setIsVideoCallActive(false);
            setActivePatient(null);
            setActiveConsultationId(null);
          }}
          patientName={activePatient}
          consultationId={activeConsultationId || ''}
          participantId="doctor-123"
          isDoctor={true}
        />
      )}
    </DashboardLayout>
  );
};

export default DoctorAppointments;
