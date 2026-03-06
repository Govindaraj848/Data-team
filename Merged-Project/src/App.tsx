import React from 'react';
import { HashRouter as Router, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import STApp from './st-live/STApp';
import TOApp from './to-verification/TOApp';
import DesignCheckPage from './design-check/DesignCheckPage';
import DiscountCheckApp from './discount-check/DiscountCheckApp';
import POExcelApp from './po-excel/POExcelApp';
import POSilverApp from './po-silver/POSilverApp';

const LandingPage: React.FC = () => {
    return (
        <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]">
            <div className="max-w-4xl w-full text-center space-y-8">
                <h1 className="text-5xl font-extrabold text-slate-800 tracking-tight">
                    Kushals Data Entry
                </h1>
                <p className="text-xl text-slate-600">Select a tool to begin your workflow</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
                    {/* ST Live Repair Tool Card */}
                    <Link
                        to="/st"
                        className="group relative bg-white rounded-2xl shadow-xl overflow-hidden transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-blue-500"
                    >
                        <div className="h-48 bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center">
                            <i className="fas fa-tools text-6xl text-white group-hover:rotate-12 transition-transform"></i>
                        </div>
                        <div className="p-8 text-left">
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">ST Live Repair</h2>
                            <p className="text-slate-600">Manage inventory list, view item details, and generate reports for ST repairs.</p>
                            <div className="mt-6 flex items-center text-blue-600 font-bold">
                                Launch Tool <i className="fas fa-arrow-right ml-2 group-hover:translate-x-2 transition-transform"></i>
                            </div>
                        </div>
                    </Link>

                    {/* TO Verification Tool Card */}
                    <Link
                        to="/to"
                        className="group relative bg-white rounded-2xl shadow-xl overflow-hidden transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-orange-500"
                    >
                        <div className="h-48 bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
                            <i className="fas fa-barcode text-6xl text-white group-hover:scale-110 transition-transform"></i>
                        </div>
                        <div className="p-8 text-left">
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">TO Verification</h2>
                            <p className="text-slate-600">Scan items for TO verification, check MRP mismatches, and manage slab discounts.</p>
                            <div className="mt-6 flex items-center text-orange-600 font-bold">
                                Launch Tool <i className="fas fa-arrow-right ml-2 group-hover:translate-x-2 transition-transform"></i>
                            </div>
                        </div>
                    </Link>

                    {/* Design Check Tool Card */}
                    <Link
                        to="/design"
                        className="group relative bg-white rounded-2xl shadow-xl overflow-hidden transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-indigo-500"
                    >
                        <div className="h-48 bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center">
                            <i className="fas fa-search text-6xl text-white group-hover:rotate-12 transition-transform"></i>
                        </div>
                        <div className="p-8 text-left">
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">Design Check</h2>
                            <p className="text-slate-600">Search customer purchase history and verify designs across different categories.</p>
                            <div className="mt-6 flex items-center text-indigo-600 font-bold">
                                Launch Tool <i className="fas fa-arrow-right ml-2 group-hover:translate-x-2 transition-transform"></i>
                            </div>
                        </div>
                    </Link>

                    {/* Discount Check Tool Card */}
                    <Link
                        to="/discount"
                        className="group relative bg-white rounded-2xl shadow-xl overflow-hidden transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-emerald-500"
                    >
                        <div className="h-48 bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                            <i className="fas fa-tags text-6xl text-white group-hover:scale-110 transition-transform"></i>
                        </div>
                        <div className="p-8 text-left">
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">Discount Check</h2>
                            <p className="text-slate-600">Quickly verify product discounts, MRP details, and view visual discount indicators.</p>
                            <div className="mt-6 flex items-center text-emerald-600 font-bold">
                                Launch Tool <i className="fas fa-arrow-right ml-2 group-hover:translate-x-2 transition-transform"></i>
                            </div>
                        </div>
                    </Link>

                    {/* PO Excel Download Tool Card */}
                    <Link
                        to="/po-excel"
                        className="group relative bg-white rounded-2xl shadow-xl overflow-hidden transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-green-500"
                    >
                        <div className="h-48 bg-gradient-to-br from-green-500 to-emerald-700 flex items-center justify-center">
                            <i className="fas fa-file-excel text-6xl text-white group-hover:scale-110 transition-transform"></i>
                        </div>
                        <div className="p-8 text-left">
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">PO Excel Download</h2>
                            <p className="text-slate-600">Download purchase orders in Excel format easily and track PO status.</p>
                            <div className="mt-6 flex items-center text-green-600 font-bold">
                                Launch Tool <i className="fas fa-arrow-right ml-2 group-hover:translate-x-2 transition-transform"></i>
                            </div>
                        </div>
                    </Link>

                    {/* PO Silver Tool Card */}
                    <Link
                        to="/po-silver"
                        className="group relative bg-white rounded-2xl shadow-xl overflow-hidden transform transition-all hover:scale-105 hover:shadow-2xl border-2 border-transparent hover:border-gray-400"
                    >
                        <div className="h-48 bg-gradient-to-br from-gray-400 to-slate-600 flex items-center justify-center">
                            <i className="fas fa-coins text-6xl text-white group-hover:rotate-12 transition-transform"></i>
                        </div>
                        <div className="p-8 text-left">
                            <h2 className="text-2xl font-bold text-slate-800 mb-2">PO Silver</h2>
                            <p className="text-slate-600">Manage and process silver purchase orders effectively with real-time tracking.</p>
                            <div className="mt-6 flex items-center text-gray-600 font-bold">
                                Launch Tool <i className="fas fa-arrow-right ml-2 group-hover:translate-x-2 transition-transform"></i>
                            </div>
                        </div>
                    </Link>
                </div>
            </div>
        </div>
    );
};

const Navigation: React.FC = () => {
    const location = useLocation();
    if (location.pathname === '/' || location.pathname === '/index.html') return null;

    return (
        <div className="fixed top-2 right-4 z-[200] flex gap-2">
            <Link
                to="/"
                className="bg-gray-800 hover:bg-black text-white px-4 py-2 rounded-full text-xs font-bold shadow-lg flex items-center gap-2 transition-all uppercase tracking-wider"
            >
                <i className="fas fa-home"></i> Home
            </Link>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <Router>
            <Navigation />
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/st/*" element={<STApp />} />
                <Route path="/to/*" element={<TOApp />} />
                <Route path="/design/*" element={<DesignCheckPage />} />
                <Route path="/discount/*" element={<DiscountCheckApp />} />
                <Route path="/po-excel/*" element={<POExcelApp />} />
                <Route path="/po-silver/*" element={<POSilverApp />} />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </Router>
    );
};

export default App;
