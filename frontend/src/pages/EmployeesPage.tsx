import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';

const DEFAULT_SORT = 'lastName,asc';

interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  department: { id: number; name: string } | null;
  hireDate: string;
  status: string;
}

interface EmployeePage {
  items: Employee[];
  page: number;
  totalItems: number;
  totalPages: number;
}

const COLUMNS = [
  { label: 'Name', sortField: 'lastName' },
  { label: 'Email', sortField: 'email' },
  { label: 'Job title', sortField: 'jobTitle' },
  { label: 'Department', sortField: 'departmentName' },
  { label: 'Hire date', sortField: 'hireDate' },
  { label: 'Status', sortField: 'status' },
];

export function EmployeesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const sort = searchParams.get('sort') ?? DEFAULT_SORT;
  const [sortField, sortDirection] = sort.split(',');
  // The URL shows 1-based pages; the API counts from 0.
  const pageNumber = Math.max(1, Number(searchParams.get('page')) || 1);

  const { data, loading, error } = useApiQuery<EmployeePage>(
    `/employees?page=${pageNumber - 1}&sort=${encodeURIComponent(sort)}`,
  );

  function sortBy(field: string) {
    const direction = field === sortField && sortDirection === 'asc' ? 'desc' : 'asc';
    setSearchParams({ sort: `${field},${direction}` });
  }

  function goToPage(page: number) {
    setSearchParams({ page: String(page), sort });
  }

  function ariaSort(field: string) {
    if (field !== sortField) return undefined;
    return sortDirection === 'desc' ? 'descending' : 'ascending';
  }

  return (
    <>
      <h1>Employees</h1>
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} />}
      {data && data.totalItems === 0 && (
        <>
          <p>No employees yet</p>
          <p>
            <Link to="/employees/new">Add employee</Link>
          </p>
        </>
      )}
      {data && data.items.length > 0 && (
        <>
          <div className="table-scroll">
            <table>
              <caption className="visually-hidden">Employees</caption>
              <thead>
                <tr>
                  {COLUMNS.map((column) => (
                    <th key={column.sortField} scope="col" aria-sort={ariaSort(column.sortField)}>
                      <button type="button" onClick={() => sortBy(column.sortField)}>
                        {column.label}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((employee) => (
                  <tr
                    key={employee.id}
                    className="clickable-row"
                    onClick={() => navigate(`/employees/${employee.id}`)}
                  >
                    <td>
                      <Link to={`/employees/${employee.id}`} onClick={(e) => e.stopPropagation()}>
                        {employee.firstName} {employee.lastName}
                      </Link>
                    </td>
                    <td>{employee.email}</td>
                    <td>{employee.jobTitle}</td>
                    <td>{employee.department?.name}</td>
                    <td>{employee.hireDate}</td>
                    <td>{employee.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav aria-label="Pages">
            <button type="button" disabled={pageNumber <= 1} onClick={() => goToPage(pageNumber - 1)}>
              Previous
            </button>{' '}
            <span>
              Page {pageNumber} of {data.totalPages}
            </span>{' '}
            <button
              type="button"
              disabled={pageNumber >= data.totalPages}
              onClick={() => goToPage(pageNumber + 1)}
            >
              Next
            </button>
          </nav>
        </>
      )}
    </>
  );
}
