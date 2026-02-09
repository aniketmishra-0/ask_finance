// Skeleton Loading Components

export const Skeleton = ({ className = '', width, height, rounded = 'md' }) => {
    const style = {
        width: width || '100%',
        height: height || '1rem',
    };

    return (
        <div
            className={`skeleton skeleton-${rounded} ${className}`}
            style={style}
        />
    );
};

export const SkeletonText = ({ lines = 3, className = '' }) => {
    return (
        <div className={`skeleton-text ${className}`}>
            {[...Array(lines)].map((_, i) => (
                <Skeleton
                    key={i}
                    width={i === lines - 1 ? '70%' : '100%'}
                    height="0.875rem"
                    className="mb-2"
                />
            ))}
        </div>
    );
};

export const SkeletonCard = ({ className = '' }) => {
    return (
        <div className={`card skeleton-card ${className}`}>
            <div className="card-body">
                <Skeleton width="40%" height="1rem" className="mb-3" />
                <Skeleton height="2rem" className="mb-2" />
                <SkeletonText lines={2} />
            </div>
        </div>
    );
};

export const SkeletonStatCard = ({ className = '' }) => {
    return (
        <div className={`stat-card ${className}`}>
            <Skeleton width="48px" height="48px" rounded="lg" />
            <div className="stat-content">
                <Skeleton width="60%" height="0.75rem" className="mb-2" />
                <Skeleton width="80%" height="1.5rem" />
            </div>
        </div>
    );
};

export const SkeletonTableRow = ({ columns = 5 }) => {
    return (
        <tr>
            {[...Array(columns)].map((_, i) => (
                <td key={i}>
                    <Skeleton width={i === 0 ? '60%' : i === columns - 1 ? '80px' : '80%'} />
                </td>
            ))}
        </tr>
    );
};

export const SkeletonTable = ({ rows = 5, columns = 5, className = '' }) => {
    return (
        <div className={`table-container ${className}`}>
            <table className="table">
                <thead>
                    <tr>
                        {[...Array(columns)].map((_, i) => (
                            <th key={i}>
                                <Skeleton width="70%" height="0.75rem" />
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {[...Array(rows)].map((_, i) => (
                        <SkeletonTableRow key={i} columns={columns} />
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export const SkeletonDashboard = () => {
    return (
        <div className="page-container">
            {/* Page Header Skeleton */}
            <div className="page-header">
                <div>
                    <Skeleton width="200px" height="1.5rem" className="mb-2" />
                    <Skeleton width="300px" height="0.875rem" />
                </div>
                <div className="flex gap-3">
                    <Skeleton width="100px" height="40px" rounded="lg" />
                    <Skeleton width="100px" height="40px" rounded="lg" />
                </div>
            </div>

            {/* Stats Grid Skeleton */}
            <div className="stats-grid mb-6">
                {[...Array(4)].map((_, i) => (
                    <SkeletonStatCard key={i} />
                ))}
            </div>

            {/* Charts Skeleton */}
            <div className="grid-2">
                <SkeletonCard />
                <SkeletonCard />
            </div>
        </div>
    );
};

export default Skeleton;
