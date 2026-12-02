import { BrowserRouter, Routes, Route } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout";
import UserLayout from "./layouts/UserLayout";

import RequireAuth from "./components/auth/RequireAuth";
import RedirectIfAuthenticated from "./components/auth/RedirectIfAuthenticated";
import RequirePermission from "./components/auth/RequirePermission";
import RequireTeachingSupervisionEvaluator from "./components/auth/RequireTeachingSupervisionEvaluator";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Contact from "./pages/Contact";
import Dashboard from "./pages/Dashboard";
import AttendanceIndex from "./pages/attendance/Index";

import StudentsIndex from "./pages/students/Index";
import EnrollmentIndex from "./pages/enrollments/Index";
import TeacherClassScheduleIndex from "@/spa/pages/class-schedules/Index";

import DashboardIndex from "./pages/dashboard/Index";
import AdvisorAttendanceIndex from "./pages/advisor-attendance/Index";

import Profile from "./pages/account/Profile";
import ChangePassword from "./pages/account/ChangePassword";

import NotificationsIndex from "./pages/notifications/Index";
import GuardianAttendanceIndex from "./pages/guardian/attendance/Index";
import MorningAssemblyIndex from "./pages/morning-assembly/Index";
import TeachingSupervisionIndex from "./pages/teaching-supervision/Index";
import EvaluatorAssignmentsPage from "./pages/teaching-supervision/evaluator/EvaluatorAssignmentsPage";
import AiAssistantIndex from "./pages/ai-assistant/Index";

export default function Router() {
    return (
        <BrowserRouter>
            <Routes>
                <Route
                    element={
                        <RedirectIfAuthenticated>
                            <PublicLayout />
                        </RedirectIfAuthenticated>
                    }
                >
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route
                        path="/contact"
                        element={<Contact variant="public" />}
                    />
                </Route>

                <Route
                    element={
                        <RequireAuth>
                            <UserLayout />
                        </RequireAuth>
                    }
                >
                    {/* <Route path="/dashboard" element={<Dashboard />} /> */}
                    <Route path="/dashboard" element={<DashboardIndex />} />

                    <Route path="/profile" element={<Profile />} />
                    <Route
                        path="/change-password"
                        element={<ChangePassword />}
                    />

                    <Route
                        path="/help/contact"
                        element={<Contact variant="auth" />}
                    />

                    <Route
                        path="/notifications"
                        element={<NotificationsIndex />}
                    />

                    <Route
                        path="/ai-assistant"
                        element={<AiAssistantIndex />}
                    />

                    <Route
                        path="/teacher/attendance"
                        element={
                            <RequirePermission permission="teacher-attendance.view">
                                <AttendanceIndex />
                            </RequirePermission>
                        }
                    />
                    <Route
                        path="/teacher/morning-assembly"
                        element={
                            <RequirePermission permission="morning-assembly.view">
                                <MorningAssemblyIndex />
                            </RequirePermission>
                        }
                    />
                    <Route
                        path="/teacher/advisor-attendance"
                        element={
                            <RequirePermission permission="advisor-attendance.view">
                                <AdvisorAttendanceIndex />
                            </RequirePermission>
                        }
                    />
                    <Route
                        path="/teacher/class-schedules"
                        element={
                            <RequirePermission permission="teacher-class-schedules.view">
                                <TeacherClassScheduleIndex />
                            </RequirePermission>
                        }
                    />
                    <Route
                        path="/teacher/students"
                        element={
                            <RequirePermission permission="advisor-students.view">
                                <StudentsIndex />
                            </RequirePermission>
                        }
                    />
                    <Route
                        path="/teacher/enrollments"
                        element={
                            <RequirePermission permission="teacher-enrollments.view">
                                <EnrollmentIndex />
                            </RequirePermission>
                        }
                    />

                    <Route
                        path="/teaching-supervision"
                        element={
                            <RequirePermission permission="teaching-supervision.view">
                                <TeachingSupervisionIndex />
                            </RequirePermission>
                        }
                    />
                    <Route
                        path="/teaching-supervision/evaluations"
                        element={
                            <RequirePermission permission="teaching-supervision.view-assigned">
                                <RequireTeachingSupervisionEvaluator>
                                    <EvaluatorAssignmentsPage />
                                </RequireTeachingSupervisionEvaluator>
                            </RequirePermission>
                        }
                    />

                    <Route
                        path="/guardian/attendance"
                        element={
                            <RequirePermission permission="guardian-attendance.view">
                                <GuardianAttendanceIndex />
                            </RequirePermission>
                        }
                    />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
