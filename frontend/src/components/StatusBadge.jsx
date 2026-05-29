// File Path: rpms/frontend/src/components/StatusBadge.jsx

import React from 'react';

/**
 * StatusBadge Component
 * Displays styled badge matching the design system rules.
 * 
 * @param {string} status - Values like 'Paid', 'Pending', 'In Progress', 'Resolved'
 */
const StatusBadge = ({ status }) => {
    let badgeClass = 'badge ';

    switch (status) {
        case 'Paid':
        case 'Resolved':
            badgeClass += 'badge-paid'; // Green badge
            break;
        case 'Pending':
            badgeClass += 'badge-pending'; // Orange/Yellow badge
            break;
        case 'In Progress':
            badgeClass += 'badge-progress'; // Blue badge
            break;
        default:
            badgeClass += 'badge-secondary'; // Slate badge
    }

    return (
        <span className={badgeClass}>
            {status}
        </span>
    );
};

export default StatusBadge;
