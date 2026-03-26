import React, { useState, useMemo, useEffect, useContext } from 'react';
import Navbar from '../Components/Navbar';
import {
  IconSearch,
  IconPlus,
  IconDeviceFloppy,
  IconMathFunction,
  IconCalculator,
  IconChevronDown,
  IconAlertTriangle,
  IconClock,
  IconCalendarCheck,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

// ─── CSC MINUTE TO DAY CONVERSION TABLE ───
const MINUTE_CONVERSION_TABLE = [
  { min: 1, val: ".002" }, { min: 2, val: ".004" }, { min: 3, val: ".006" }, { min: 4, val: ".008" },
  { min: 5, val: ".010" }, { min: 6, val: ".012" }, { min: 7, val: ".015" }, { min: 8, val: ".017" },
  { min: 9, val: ".019" }, { min: 10, val: ".021" }, { min: 11, val: ".023" }, { min: 12, val: ".025" },
  { min: 13, val: ".027" }, { min: 14, val: ".029" }, { min: 15, val: ".031" }, { min: 16, val: ".033" },
  { min: 17, val: ".035" }, { min: 18, val: ".037" }, { min: 19, val: ".040" }, { min: 20, val: ".042" },
  { min: 21, val: ".044" }, { min: 22, val: ".046" }, { min: 23, val: ".048" }, { min: 24, val: ".050" },
  { min: 25, val: ".052" }, { min: 26, val: ".054" }, { min: 27, val: ".056" }, { min: 28, val: ".058" },
  { min: 29, val: ".060" }, { min: 30, val: ".062" }, { min: 31, val: ".065" }, { min: 32, val: ".067" },
  { min: 33, val: ".069" }, { min: 34, val: ".071" }, { min: 35, val: ".073" }, { min: 36, val: ".075" },
  { min: 37, val: ".077" }, { min: 38, val: ".079" }, { min: 39, val: ".081" }, { min: 40, val: ".083" },
  { min: 41, val: ".085" }, { min: 42, val: ".087" }, { min: 43, val: ".090" }, { min: 44, val: ".092" },
  { min: 45, val: ".094" }, { min: 46, val: ".096" }, { min: 47, val: ".098" }, { min: 48, val: ".100" },
  { min: 49, val: ".102" }, { min: 50, val: ".104" }, { min: 51, val: ".106" }, { min: 52, val: ".108" },
  { min: 53, val: ".110" }, { min: 54, val: ".112" }, { min: 55, val: ".115" }, { min: 56, val: ".117" },
  { min: 57, val: ".119" }, { min: 58, val: ".121" }, { min: 59, val: ".123" }, { min: 60, val: ".125" }
];

export default function UserBalance() {
  // State
  const [employees, setEmployees] = useState([]);        // Will come from backend
  const [selectedId, setSelectedId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [accrualApplied, setAccrualApplied] = useState(false);
  const [convertMode, setConvertMode] = useState('Minutes');
  const [timeInput, setTimeInput] = useState("");

  const { isAuthenticated, loading } = useContext(AuthContext);
  const navigate = useNavigate();

  // ─── AUTH GUARD ───
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, loading, navigate]);

  // Format number to 3 decimal places
  const formatValue = (val) =>
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(val || 0);

  // Get selected employee
  const selectedEmployee = useMemo(() =>
    employees.find((e) => e.id === selectedId),
    [employees, selectedId]
  );

  const numericInput = parseFloat(timeInput) || 0;

  // Calculate equivalent day (Minutes or Hours)
  const equivalentDay = useMemo(() => {
    if (convertMode === 'Minutes') {
      const entry = MINUTE_CONVERSION_TABLE.find(
        (item) => item.min === Math.round(numericInput)
      );
      return entry ? parseFloat(entry.val) : numericInput * 0.0020833;
    }
    return numericInput * 0.125; // Hours → Day
  }, [numericInput, convertMode]);

  const accrualVL = accrualApplied ? 1.250 : 0;
  const totalDeductions = (selectedEmployee?.calendar_scan?.vl || 0) +
                         (convertMode === 'Minutes' ? equivalentDay : 0);

  const finalVL = (selectedEmployee?.vl_balance || 0) + accrualVL - totalDeductions;

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-[#8B5E3C] mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFCFB] font-sans text-[#4A3E3E]">
      <Navbar />

      <div className="flex pt-16 h-screen overflow-hidden">
        {/* Sidebar - Employee List */}
        <aside className="w-72 bg-white border-r border-gray-100 flex flex-col">
          <div className="p-4 border-b border-gray-50">
            <h2 className="text-sm font-bold mb-3">Employees</h2>
            <div className="relative">
              <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" size={14} />
              <input
                type="text"
                placeholder="Search name or position..."
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-100 rounded-md text-xs outline-none focus:ring-1 focus:ring-[#8B5E3C]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {employees
              .filter((emp) =>
                emp.name.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((emp) => (
                <div
                  key={emp.id}
                  onClick={() => {
                    setSelectedId(emp.id);
                    setAccrualApplied(false);
                    setTimeInput("");
                  }}
                  className={`px-5 py-4 cursor-pointer border-b border-gray-50 flex items-center gap-3 transition-all
                    ${selectedId === emp.id
                      ? 'bg-white border-l-4 border-l-[#8B5E3C] shadow-sm'
                      : 'hover:bg-gray-50'
                    }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold
                    ${selectedId === emp.id
                      ? 'bg-[#F5F1EE] text-[#8B5E3C]'
                      : 'bg-gray-100 text-gray-400'
                    }`}>
                    {emp.name.charAt(0)}
                  </div>
                  <div>
                    <p className={`text-[11px] font-bold ${selectedId === emp.id ? 'text-[#8B5E3C]' : 'text-gray-600'}`}>
                      {emp.name}
                    </p>
                    <p className="text-[9px] text-gray-400 uppercase tracking-tighter">{emp.position}</p>
                  </div>
                </div>
              ))}
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-8 space-y-6">
          {selectedEmployee ? (
            <>
              {/* Header */}
              <div className="flex justify-between items-start">
                <div>
                  <h1 className="text-xl font-bold text-[#2D2424]">{selectedEmployee.name}</h1>
                  <p className="text-xs text-gray-400">
                    {selectedEmployee.position} — Leave Credit Processing
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setAccrualApplied(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-md text-xs border border-gray-200 bg-white hover:bg-gray-50 font-medium transition-colors"
                  >
                    <IconPlus size={16} /> Apply Monthly Accrual
                  </button>

                  <button className="flex items-center gap-2 px-4 py-2 bg-[#8B5E3C] text-white rounded-md text-xs hover:bg-[#704A2F] font-medium shadow-sm transition-colors">
                    <IconDeviceFloppy size={16} /> Save / Post
                  </button>
                </div>
              </div>

              {/* Balance Comparison & Calendar Scan */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Balance Comparison */}
                <section className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm">
                  <h3 className="text-xs font-bold text-gray-700 mb-6">Balance Comparison</h3>
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase font-bold mb-2">Vacation Leave</p>
                      <p className="text-sm font-bold tracking-tight">
                        <span className="text-gray-900">{formatValue(selectedEmployee.vl_balance)}</span>
                        <span className="mx-2 text-gray-300">→</span>
                        <span className="text-[#8B5E3C]">{formatValue(finalVL)}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase font-bold mb-2">Sick Leave</p>
                      <p className="text-sm font-bold tracking-tight">
                        <span className="text-gray-900">{formatValue(selectedEmployee.sl_balance)}</span>
                        <span className="mx-2 text-gray-300">→</span>
                        <span className="text-[#D97706]">{formatValue(selectedEmployee.sl_balance)}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase font-bold mb-2">Special Privilege</p>
                      <p className="text-sm font-bold tracking-tight">
                        <span className="text-gray-900">{formatValue(selectedEmployee.spl_balance)}</span>
                        <span className="mx-2 text-gray-300">→</span>
                        <span className="text-[#059669]">{formatValue(selectedEmployee.spl_balance)}</span>
                      </p>
                    </div>
                  </div>
                </section>

                {/* Calendar Auto-Scan */}
                <section className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="p-1.5 bg-[#F0FDF4] rounded text-[#166534]">
                      <IconCalendarCheck size={16} />
                    </div>
                    <h3 className="text-xs font-bold text-gray-700">Calendar Auto-Scan</h3>
                  </div>
                  <p className="text-[10px] text-gray-400 mb-6">5 day(s) detected from approved entries</p>

                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: "Used VL", val: selectedEmployee.calendar_scan?.vl || 0, color: "text-gray-900" },
                      { label: "Used SL", val: selectedEmployee.calendar_scan?.sl || 0, color: "text-[#DC2626]" },
                      { label: "Used FL", val: selectedEmployee.calendar_scan?.fl || 0, color: "text-[#DC2626]" },
                      { label: "Used SPL", val: selectedEmployee.calendar_scan?.spl || 0, color: "text-[#059669]" },
                    ].map((item) => (
                      <div key={item.label} className="text-center">
                        <p className={`text-xl font-bold font-mono ${item.color}`}>{item.val}</p>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-tighter">{item.label}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Tardiness / Undertime + Forced Leave */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Tardiness / Undertime */}
                <section className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="p-1.5 bg-[#FEF2F2] rounded text-[#991B1B]">
                      <IconClock size={16} />
                    </div>
                    <h3 className="text-xs font-bold text-gray-700">Tardiness / Undertime</h3>
                  </div>
                  <p className="text-[10px] text-gray-400 mb-6">Only manual input required</p>

                  <div className="flex justify-between items-end">
                    <div className="w-2/3">
                      <label className="text-[10px] font-bold text-gray-400 mb-2 block">Total Minutes (this month)</label>
                      <input
                        type="number"
                        placeholder="0"
                        className="w-full bg-gray-50 border border-gray-100 rounded-md p-3 text-sm font-mono focus:bg-white outline-none transition-all"
                        value={timeInput}
                        onChange={(e) => setTimeInput(e.target.value)}
                      />
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-bold text-gray-400 uppercase mb-1">VL Deduction</p>
                      <p className="text-2xl font-bold font-mono text-[#DC2626] tracking-tighter">
                        -{formatValue(equivalentDay)}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Forced Leave Status */}
                <section className="bg-white p-6 rounded-lg border border-gray-100 shadow-sm">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-[#FEF2F2] rounded text-[#991B1B]">
                        <IconAlertTriangle size={16} />
                      </div>
                      <h3 className="text-xs font-bold text-gray-700">Forced Leave Status</h3>
                    </div>
                    <span className="text-[8px] font-bold bg-[#FEF2F2] text-[#991B1B] px-2 py-0.5 rounded-full uppercase">
                      Mandatory 5-day FL
                    </span>
                  </div>

                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden mb-3">
                    <div
                      className="bg-[#8B5E3C] h-full transition-all duration-1000 ease-in-out"
                      style={{ width: `${((selectedEmployee.used_fl_this_year || 0) / 5) * 100}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-[10px] font-bold text-gray-500 mb-6">
                    <span>{selectedEmployee.used_fl_this_year || 0}/5 days used</span>
                    <span>Unused FL: {5 - (selectedEmployee.used_fl_this_year || 0)}</span>
                  </div>

                  <div className="bg-[#FEF2F2] border border-[#FEE2E2] p-3 rounded flex items-center gap-2 text-[#991B1B]">
                    <IconAlertTriangle size={14} />
                    <span className="text-[10px] font-bold tracking-tight">
                      {5 - (selectedEmployee.used_fl_this_year || 0)} FL day(s) still required before year-end
                    </span>
                  </div>
                </section>
              </div>

              {/* Conversion Workspace + Calculation Breakdown */}
              <section className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                <div className="flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-gray-100">
                  {/* Conversion Workspace */}
                  <div className="flex-1 p-8">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="p-1.5 bg-[#F8F9FA] rounded text-gray-500">
                        <IconCalculator size={18} />
                      </div>
                      <h3 className="text-sm font-bold text-gray-700">Conversion Workspace</h3>
                    </div>
                    <p className="text-xs text-gray-400 mb-10">Working Hours / Minutes → Fractions of a Day</p>

                    <div className="flex flex-wrap gap-10">
                      <div className="w-40">
                        <label className="text-[10px] font-bold text-gray-400 uppercase mb-4 block">Convert</label>
                        <div className="flex p-1 bg-gray-50 border border-gray-100 rounded-md">
                          {['Minutes', 'Hours'].map((mode) => (
                            <button
                              key={mode}
                              onClick={() => setConvertMode(mode)}
                              className={`flex-1 py-2 text-xs font-bold rounded transition-all
                                ${convertMode === mode ? 'bg-[#8B5E3C] text-white shadow-sm' : 'text-gray-400'}`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="w-48">
                        <label className="text-[10px] font-bold text-gray-400 uppercase mb-4 block">{convertMode}</label>
                        <input
                          type="number"
                          placeholder="0"
                          className="w-full bg-gray-50 border border-gray-100 rounded-md p-3 text-xl font-mono outline-none focus:bg-white transition-colors"
                          value={timeInput}
                          onChange={(e) => setTimeInput(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-gray-400 uppercase mb-4 block">Equivalent (Day)</label>
                        <p className="text-4xl font-bold font-mono tracking-tighter text-[#8B5E3C]">
                          {formatValue(equivalentDay)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Calculation Breakdown */}
                  <div className="flex-1 p-8 bg-gray-50/20">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="p-1.5 bg-[#F8F9FA] rounded text-[#8B5E3C]">
                        <IconMathFunction size={18} />
                      </div>
                      <h3 className="text-sm font-bold text-gray-700 uppercase tracking-tighter">Calculation Breakdown</h3>
                    </div>
                    <p className="text-xs text-gray-400 mb-10">Formula-based audit trail</p>

                    <div className="space-y-4 max-w-sm">
                      <div className="flex justify-between text-xs border-b border-gray-100 pb-2">
                        <span className="text-gray-500 font-medium">Starting VL Balance</span>
                        <span className="font-mono font-bold text-gray-700">
                          {formatValue(selectedEmployee.vl_balance)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs border-b border-gray-100 pb-2 text-emerald-600">
                        <span className="font-medium">Monthly Accrual (+)</span>
                        <span className="font-mono font-bold">+{formatValue(accrualVL)}</span>
                      </div>
                      <div className="flex justify-between text-xs border-b border-gray-100 pb-2 text-red-500">
                        <span className="font-medium">Leave & Undertime Deductions (-)</span>
                        <span className="font-mono font-bold">-{formatValue(totalDeductions)}</span>
                      </div>
                      <div className="flex justify-between text-sm pt-4">
                        <span className="font-bold text-gray-800">Final Adjusted Balance</span>
                        <span className="font-mono font-bold text-[#8B5E3C] text-lg">
                          {formatValue(finalVL)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Reference Table */}
                <details className="group border-t border-gray-100">
                  <summary className="list-none cursor-pointer p-4 flex items-center gap-2 text-xs font-bold text-[#8B5E3C] hover:bg-gray-50 transition-colors">
                    <IconChevronDown size={16} className="group-open:rotate-180 transition-transform" />
                    <span className="group-open:hidden">Show Full Reference Table (1-60 minutes)</span>
                    <span className="hidden group-open:inline">Hide Full Reference Table (1-60 minutes)</span>
                  </summary>
                  <div className="p-6 bg-white border-t border-gray-50">
                    <div className="grid grid-cols-6 border border-gray-200">
                      {Array.from({ length: 60 }).map((_, index) => {
                        const data = MINUTE_CONVERSION_TABLE[index];
                        const isEvenCol = Math.floor(index / 10) % 2 === 0;
                        return (
                          <div
                            key={index}
                            className={`p-2 text-center text-[11px] font-mono border border-gray-100
                              ${isEvenCol ? 'bg-white' : 'bg-gray-50'}`}
                          >
                            {data ? `${data.min} min → ${data.val}` : ''}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </details>
              </section>

              {/* Ledger Section (Ready for dynamic data) */}
              <section className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden mb-12">
                <div className="p-6 border-b border-gray-50">
                  <h3 className="text-xs font-bold text-gray-700">Status of Leave Credits</h3>
                  <p className="text-[10px] text-gray-400">Transaction ledger</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[9px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50">
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Particulars</th>
                        <th className="px-4 py-4 text-center">Earned (+1.25)</th>
                        <th className="px-4 py-4 text-center">Used VL</th>
                        <th className="px-4 py-4 text-center">Used SL</th>
                        <th className="px-4 py-4 text-center">Used FL</th>
                        <th className="px-4 py-4 text-center">Total UT</th>
                        <th className="px-4 py-4 text-right">Remaining VL</th>
                        <th className="px-6 py-4 text-right">Remaining SL</th>
                      </tr>
                    </thead>
                    <tbody className="text-[11px] font-mono divide-y divide-gray-50">
                      <tr className="bg-white">
                        <td className="px-6 py-4 text-gray-400">—</td>
                        <td className="px-6 py-4 font-bold">Beginning Balance</td>
                        <td className="px-4 py-4 text-center text-gray-300">—</td>
                        <td className="px-4 py-4 text-center text-gray-300">—</td>
                        <td className="px-4 py-4 text-center text-gray-300">—</td>
                        <td className="px-4 py-4 text-center text-gray-300">—</td>
                        <td className="px-4 py-4 text-center text-gray-300">—</td>
                        <td className="px-4 py-4 text-right font-bold text-gray-800">
                          {formatValue(selectedEmployee.vl_balance)}
                        </td>
                        <td className="px-6 py-4 text-right font-bold text-gray-800">
                          {formatValue(selectedEmployee.sl_balance)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              Select an employee from the sidebar to view leave balance
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
