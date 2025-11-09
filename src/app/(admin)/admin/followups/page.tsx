import { Breadcrumbs } from "@/components/Breadcrumbs/breadcrumbs";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { Calendar, Clock, Bell, CheckCircle2 } from "lucide-react";

const page = () => {
  const breadcrumbs = [
    { label: "Admin", href: "/admin/dashboard" },
    { label: "Follow Ups", href: "/admin/followups" },
  ];
  return (
    <div>
      <StrictUserPermissionsWrapper permission={PERMISSIONS.CUSTOMER.FOLLOWUPS}>
        <Breadcrumbs items={breadcrumbs} />

        {/* Coming Soon Section */}
        <div className="min-h-[calc(100vh-400px)] flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
          <div className="max-w-4xl mx-auto px-4 py-16 text-center">
            {/* Icon Grid */}
            <div className="flex justify-center gap-6 mb-8">
              <div
                className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center animate-bounce"
                style={{ animationDelay: "0s" }}
              >
                <Calendar className="w-8 h-8 text-blue-600" />
              </div>
              <div
                className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center animate-bounce"
                style={{ animationDelay: "0.1s" }}
              >
                <Clock className="w-8 h-8 text-purple-600" />
              </div>
              <div
                className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center animate-bounce"
                style={{ animationDelay: "0.2s" }}
              >
                <Bell className="w-8 h-8 text-indigo-600" />
              </div>
              <div
                className="w-16 h-16 bg-cyan-100 rounded-2xl flex items-center justify-center animate-bounce"
                style={{ animationDelay: "0.3s" }}
              >
                <CheckCircle2 className="w-8 h-8 text-cyan-600" />
              </div>
            </div>

            {/* Main Content */}
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-4">
              Follow-Ups
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600 mt-2">
                Coming Soon
              </span>
            </h1>

            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              We're working hard to bring you an amazing follow-up management
              system. Track customer interactions, schedule reminders, and never
              miss an important follow-up.
            </p>

            {/* Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12 max-w-3xl mx-auto">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <Calendar className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Scheduled Follow-ups
                </h3>
                <p className="text-sm text-gray-600">
                  Organize and schedule customer follow-ups with smart calendar
                  integration
                </p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <Bell className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Smart Reminders
                </h3>
                <p className="text-sm text-gray-600">
                  Get notified before important follow-ups to ensure timely
                  communication
                </p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <CheckCircle2 className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Task Management
                </h3>
                <p className="text-sm text-gray-600">
                  Track completion status and manage follow-up tasks efficiently
                </p>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
                  <Clock className="w-6 h-6 text-cyan-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">
                  Activity Timeline
                </h3>
                <p className="text-sm text-gray-600">
                  View complete history of customer interactions and follow-up
                  activities
                </p>
              </div>
            </div>

            {/* Status Badge */}
            <div className="mt-12 inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-full text-sm font-medium">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              Under Development
            </div>
          </div>
        </div>
      </StrictUserPermissionsWrapper>
    </div>
  );
};

export default page;
