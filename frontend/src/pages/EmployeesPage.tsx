import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { StatusBadge } from '../components/StatusBadge';

const DEFAULT_SORT = 'lastName,asc';
const SEARCH_DELAY_MS = 300;

interface Department {
  id: number;
  name: string;
}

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

  const search = searchParams.get('search') ?? '';
  const departmentId = searchParams.get('departmentId') ?? '';
  const status = searchParams.get('status') ?? '';
  const filtered = search !== '' || departmentId !== '' || status !== '';

  const query = new URLSearchParams({ page: String(pageNumber - 1), sort });
  if (search) query.set('search', search);
  if (departmentId) query.set('departmentId', departmentId);
  if (status) query.set('status', status);

  const { data, loading, error } = useApiQuery<EmployeePage>(`/employees?${query}`);
  const departments = useApiQuery<Department[]>('/departments').data;

  // The box keeps what was typed; the URL (and so the list) follows 300 ms later.
  const [searchText, setSearchText] = useState(search);
  useEffect(() => setSearchText(search), [search]);
  useEffect(() => {
    if (searchText === search) return;
    const timer = setTimeout(() => changeFilter('search', searchText), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // Any change drops the page parameter, which sends the list back to page 1.
  function changeFilter(name: string, value: string) {
    const next = new URLSearchParams(searchParams);
    next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    setSearchParams(next);
  }

  function sortBy(field: string) {
    const direction = field === sortField && sortDirection === 'asc' ? 'desc' : 'asc';
    changeFilter('sort', `${field},${direction}`);
  }

  function goToPage(page: number) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(page));
    setSearchParams(next);
  }

  function ariaSort(field: string) {
    if (field !== sortField) return undefined;
    return sortDirection === 'desc' ? 'descending' : 'ascending';
  }

  return (
    <>
      <h1>Employees</h1>
      <div className="filters">
        <label>
          Search
          <input
            type="search"
            value={searchText}
            placeholder="Name or email"
            onChange={(event) => setSearchText(event.target.value)}
          />
        </label>
        <label>
          Department
          <select value={departmentId} onChange={(event) => changeFilter('departmentId', event.target.value)}>
            <option value="">All</option>
            {(Array.isArray(departments) ? departments : []).map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(event) => changeFilter('status', event.target.value)}>
            <option value="">All</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </label>
      </div>
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} />}
      {data && data.totalItems === 0 && filtered && (
        <>
          <p>No employees match your search</p>
          <p>
            <Link to="/employees">Clear filters</Link>
          </p>
        </>
      )}
      {data && data.totalItems === 0 && !filtered && (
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
                    <td>
                      <StatusBadge status={employee.status} />
                    </td>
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
