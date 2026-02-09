import { useState, useEffect } from 'react';
import {
    Calendar as CalendarIcon, ChevronLeft, ChevronRight,
    Receipt, CreditCard, Clock, CheckCircle, AlertCircle
} from 'lucide-react';
import { billsApi, paymentsApi, centersApi } from '../services/dataService';
import { formatCurrency } from '../config/googleConfig';

const CalendarView = () => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [bills, setBills] = useState([]);
    const [payments, setPayments] = useState([]);
    const [centers, setCenters] = useState([]);
    const [selectedDate, setSelectedDate] = useState(null);
    const [viewMode, setViewMode] = useState('month'); // month, week

    useEffect(() => {
        setBills(billsApi.getAll());
        setPayments(paymentsApi.getAll());
        setCenters(centersApi.getAll());
    }, []);

    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDay = firstDay.getDay();

        const days = [];
        // Previous month days
        for (let i = 0; i < startingDay; i++) {
            const prevDate = new Date(year, month, -startingDay + i + 1);
            days.push({ date: prevDate, isCurrentMonth: false });
        }
        // Current month days
        for (let i = 1; i <= daysInMonth; i++) {
            days.push({ date: new Date(year, month, i), isCurrentMonth: true });
        }
        // Next month days
        const remaining = 42 - days.length; // 6 rows * 7 days
        for (let i = 1; i <= remaining; i++) {
            days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
        }
        return days;
    };

    const getEventsForDate = (date) => {
        const dateStr = date.toISOString().split('T')[0];

        const billsDue = bills.filter(b => b.dueDate === dateStr);
        const billsCreated = bills.filter(b => b.billDate === dateStr);
        const paymentsOnDate = payments.filter(p => p.paidDate?.split('T')[0] === dateStr);

        return { billsDue, billsCreated, paymentsOnDate };
    };

    const isToday = (date) => {
        const today = new Date();
        return date.toDateString() === today.toDateString();
    };

    const navigateMonth = (direction) => {
        setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1));
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    const days = getDaysInMonth(currentDate);
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const selectedEvents = selectedDate ? getEventsForDate(selectedDate) : null;

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Calendar</h1>
                    <p className="page-subtitle">View bills and payments schedule</p>
                </div>
                <div className="flex gap-2">
                    <button className="btn btn-secondary" onClick={goToToday}>
                        Today
                    </button>
                </div>
            </div>

            <div className="calendar-layout">
                {/* Calendar Grid */}
                <div className="calendar-main card">
                    <div className="calendar-header">
                        <button className="calendar-nav-btn" onClick={() => navigateMonth(-1)}>
                            <ChevronLeft size={20} />
                        </button>
                        <h2 className="calendar-month-title">
                            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                        </h2>
                        <button className="calendar-nav-btn" onClick={() => navigateMonth(1)}>
                            <ChevronRight size={20} />
                        </button>
                    </div>

                    <div className="calendar-grid">
                        {dayNames.map(day => (
                            <div key={day} className="calendar-day-header">{day}</div>
                        ))}
                        {days.map((day, index) => {
                            const events = getEventsForDate(day.date);
                            const hasEvents = events.billsDue.length > 0 ||
                                events.billsCreated.length > 0 ||
                                events.paymentsOnDate.length > 0;
                            const isSelected = selectedDate?.toDateString() === day.date.toDateString();

                            return (
                                <div
                                    key={index}
                                    className={`calendar-day ${!day.isCurrentMonth ? 'other-month' : ''} 
                                               ${isToday(day.date) ? 'today' : ''} 
                                               ${isSelected ? 'selected' : ''}`}
                                    onClick={() => setSelectedDate(day.date)}
                                >
                                    <span className="calendar-day-number">{day.date.getDate()}</span>
                                    {hasEvents && (
                                        <div className="calendar-events">
                                            {events.billsDue.length > 0 && (
                                                <div className="event-dot due" title={`${events.billsDue.length} bills due`}></div>
                                            )}
                                            {events.paymentsOnDate.length > 0 && (
                                                <div className="event-dot payment" title={`${events.paymentsOnDate.length} payments`}></div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="calendar-legend">
                        <div className="legend-item">
                            <div className="event-dot due"></div>
                            <span>Bills Due</span>
                        </div>
                        <div className="legend-item">
                            <div className="event-dot payment"></div>
                            <span>Payments</span>
                        </div>
                    </div>
                </div>

                {/* Events Panel */}
                <div className="calendar-sidebar card">
                    <h3 className="calendar-sidebar-title">
                        {selectedDate
                            ? selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
                            : 'Select a date'
                        }
                    </h3>

                    {selectedEvents ? (
                        <div className="calendar-events-list">
                            {selectedEvents.billsDue.length > 0 && (
                                <div className="event-section">
                                    <h4 className="event-section-title">
                                        <AlertCircle size={16} /> Bills Due ({selectedEvents.billsDue.length})
                                    </h4>
                                    {selectedEvents.billsDue.map(bill => (
                                        <div key={bill.id} className="event-item bill-due">
                                            <Receipt size={16} />
                                            <div className="event-item-content">
                                                <div className="event-item-title">{bill.vendorName}</div>
                                                <div className="event-item-amount">{formatCurrency(bill.total)}</div>
                                            </div>
                                            <span className={`badge badge-${bill.status === 'paid' ? 'success' : 'warning'}`}>
                                                {bill.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {selectedEvents.paymentsOnDate.length > 0 && (
                                <div className="event-section">
                                    <h4 className="event-section-title">
                                        <CheckCircle size={16} /> Payments ({selectedEvents.paymentsOnDate.length})
                                    </h4>
                                    {selectedEvents.paymentsOnDate.map(payment => (
                                        <div key={payment.id} className="event-item payment">
                                            <CreditCard size={16} />
                                            <div className="event-item-content">
                                                <div className="event-item-title">{payment.paymentMode}</div>
                                                <div className="event-item-amount">{formatCurrency(payment.amount)}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {selectedEvents.billsDue.length === 0 &&
                                selectedEvents.paymentsOnDate.length === 0 && (
                                    <div className="no-events">
                                        <CalendarIcon size={40} />
                                        <p>No events on this day</p>
                                    </div>
                                )}
                        </div>
                    ) : (
                        <div className="no-events">
                            <CalendarIcon size={40} />
                            <p>Click on a date to view events</p>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                .calendar-layout {
                    display: grid;
                    grid-template-columns: 1fr 320px;
                    gap: 24px;
                }
                
                @media (max-width: 968px) {
                    .calendar-layout {
                        grid-template-columns: 1fr;
                    }
                }
                
                .calendar-main {
                    min-height: 500px;
                }
                
                .calendar-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 24px;
                }
                
                .calendar-nav-btn {
                    width: 36px;
                    height: 36px;
                    border-radius: 10px;
                    border: 1px solid rgba(99,102,241,0.3);
                    background: rgba(99,102,241,0.1);
                    color: #a855f7;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s;
                }
                
                .calendar-nav-btn:hover {
                    background: rgba(99,102,241,0.2);
                }
                
                .calendar-month-title {
                    font-size: 1.3rem;
                    font-weight: 700;
                    background: linear-gradient(135deg, #7c3aed, #a855f7);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                }
                
                .calendar-grid {
                    display: grid;
                    grid-template-columns: repeat(7, 1fr);
                    gap: 4px;
                }
                
                .calendar-day-header {
                    text-align: center;
                    font-size: 12px;
                    font-weight: 600;
                    color: rgba(255,255,255,0.5);
                    padding: 8px;
                    text-transform: uppercase;
                }
                
                .calendar-day {
                    aspect-ratio: 1;
                    padding: 8px;
                    border-radius: 10px;
                    cursor: pointer;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    transition: all 0.2s;
                    background: rgba(255,255,255,0.02);
                    border: 1px solid transparent;
                }
                
                .calendar-day:hover {
                    background: rgba(99,102,241,0.1);
                    border-color: rgba(99,102,241,0.3);
                }
                
                .calendar-day.other-month {
                    opacity: 0.3;
                }
                
                .calendar-day.today {
                    background: rgba(99,102,241,0.2);
                    border-color: #7c3aed;
                }
                
                .calendar-day.selected {
                    background: linear-gradient(135deg, #7c3aed, #a855f7);
                    border-color: transparent;
                }
                
                .calendar-day.selected .calendar-day-number {
                    color: white;
                }
                
                .calendar-day-number {
                    font-size: 14px;
                    font-weight: 500;
                    color: rgba(255,255,255,0.8);
                }
                
                .calendar-events {
                    display: flex;
                    gap: 4px;
                    margin-top: 4px;
                }
                
                .event-dot {
                    width: 6px;
                    height: 6px;
                    border-radius: 50%;
                }
                
                .event-dot.due {
                    background: #f59e0b;
                }
                
                .event-dot.payment {
                    background: #10b981;
                }
                
                .calendar-legend {
                    display: flex;
                    gap: 20px;
                    justify-content: center;
                    margin-top: 20px;
                    padding-top: 16px;
                    border-top: 1px solid rgba(255,255,255,0.1);
                }
                
                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: rgba(255,255,255,0.6);
                }
                
                .calendar-sidebar-title {
                    font-size: 1rem;
                    font-weight: 600;
                    margin-bottom: 16px;
                    color: rgba(255,255,255,0.9);
                }
                
                .event-section {
                    margin-bottom: 20px;
                }
                
                .event-section-title {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 13px;
                    font-weight: 600;
                    color: rgba(255,255,255,0.7);
                    margin-bottom: 12px;
                }
                
                .event-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px;
                    background: rgba(255,255,255,0.03);
                    border-radius: 10px;
                    margin-bottom: 8px;
                    border: 1px solid rgba(255,255,255,0.05);
                }
                
                .event-item svg {
                    color: #a855f7;
                }
                
                .event-item-content {
                    flex: 1;
                }
                
                .event-item-title {
                    font-weight: 500;
                    font-size: 14px;
                }
                
                .event-item-amount {
                    font-size: 12px;
                    color: rgba(255,255,255,0.6);
                }
                
                .no-events {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 40px;
                    color: rgba(255,255,255,0.4);
                    text-align: center;
                }
                
                .no-events svg {
                    margin-bottom: 12px;
                    opacity: 0.5;
                }
            `}</style>
        </div>
    );
};

export default CalendarView;
