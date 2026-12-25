import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApiQuery } from '../api/useApiQuery';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { PageHeader } from '../components/PageHeader';
import { TableSkeleton } from '../components/Skeleton';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { RowMenu } from '../components/RowMenu';
import { formatDate } from '../format';

const DEFAULT_SORT = 'lastName,asc';
const SEARCH_DELAY_MS = 300;
const PAGE_SIZE = 20;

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

  const { data, loading, error, retry } = useApiQuery<EmployeePage>(`/employees?${query}`);
  const departments = useApiQuery<Department[]>('/departments').data;

  // The box keeps what was typed; the URL (and so the list) follows 300 ms later.
  const [searchText, setSearchText] = useState(search);
  const [seenSearch, setSeenSearch] = useState(search);
  if (search !== seenSearch) {
    // The address changed (for example Clear filters): show it in the box.
    setSeenSearch(search);
    setSearchText(search);
  }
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

  const isEmptyList = data !== null && data.totalItems === 0 && !filtered;
  const first = (pageNumber - 1) * PAGE_SIZE + 1;

  return (
    <>
      <PageHeader
        title="Employees"
        description={
          data
            ? `${data.totalItems} ${data.totalItems === 1 ? 'person' : 'people'}${filtered ? ' match your filters' : ' in the company'}`
            : 'Find, review and manage everyone in the company.'
        }
        action={
          !isEmptyList && (
            <ButtonLink variant="primary" to="/employees/new">
              <Plus size={16} aria-hidden />
              Add employee
            </ButtonLink>
          )
        }
      />
      <Card>
        <div className="toolbar">
          <div className="field grow">
            <label htmlFor="employee-search">Search</label>
            <div className="search">
              <Search size={16} aria-hidden />
              <input
                id="employee-search"
                className="input"
                type="search"
                value={searchText}
                placeholder="Name or email"
                onChange={(event) => setSearchText(event.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="employee-department">Department</label>
            <select
              id="employee-department"
              className="select"
              value={departmentId}
              onChange={(event) => changeFilter('departmentId', event.target.value)}
            >
              <option value="">All</option>
              {(Array.isArray(departments) ? departments : []).map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>
          <div className="toolbar-chips" role="group" aria-label="Status">
            <span className="label" aria-hidden="true">
              Status
            </span>
            <div className="chips">
              {[
                { value: '', label: 'All' },
                { value: 'ACTIVE', label: 'Active' },
                { value: 'INACTIVE', label: 'Inactive' },
              ].map((chip) => (
                <button
                  key={chip.value}
                  type="button"
                  className="chip"
                  aria-pressed={status === chip.value}
                  onClick={() => changeFilter('status', chip.value)}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        {loading && <TableSkeleton rows={8} />}
        {error && (
          <div className="card-body">
            <ErrorBanner message={error} onRetry={retry} />
          </div>
        )}
        {data && data.totalItems === 0 && filtered && (
          <EmptyState
            icon={Search}
            title="No employees match your search"
            description="Try a different name or clear the filters."
            action={
              <ButtonLink to="/employees">Clear filters</ButtonLink>
            }
          />
        )}
        {isEmptyList && (
          <EmptyState
            icon={Users}
            title="No employees yet"
            description="Add your first employee to start building the team."
            action={
              <ButtonLink variant="primary" to="/employees/new">
                <Plus size={16} aria-hidden />
                Add employee
              </ButtonLink>
            }
          />
        )}
        {data && data.items.length > 0 && (
          <>
            <DataTable caption="Employees" stacked>
              <thead>
                <tr>
                  {COLUMNS.map((column) => (
                    <th key={column.sortField} scope="col" aria-sort={ariaSort(column.sortField)}>
                      <button type="button" className="sort-btn" onClick={() => sortBy(column.sortField)}>
                        {column.label}
                        {column.sortField === sortField &&
                          (sortDirection === 'desc' ? (
                            <ArrowDown size={14} aria-hidden />
                          ) : (
                            <ArrowUp size={14} aria-hidden />
                          ))}
                      </button>
                    </th>
                  ))}
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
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
                      <div className="person">
                        <Avatar firstName={employee.firstName} lastName={employee.lastName} />
                        <div>
                          <Link to={`/employees/${employee.id}`} onClick={(e) => e.stopPropagation()}>
                            {employee.firstName} {employee.lastName}
                          </Link>
                          <span className="person-email">{employee.email}</span>
                        </div>
                      </div>
                    </td>
                    <td>{employee.jobTitle}</td>
                    <td>{employee.department && <Badge tone="info">{employee.department.name}</Badge>}</td>
                    <td>{formatDate(employee.hireDate)}</td>
                    <td>
                      <StatusBadge status={employee.status} />
                    </td>
                    <td className="num cell-menu">
                      <RowMenu
                        label={`Actions for ${employee.firstName} ${employee.lastName}`}
                        items={[
                          { label: 'View profile', to: `/employees/${employee.id}`, icon: Eye },
                          { label: 'Edit', to: `/employees/${employee.id}/edit`, icon: Pencil },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <nav aria-label="Pages" className="pagination">
              <span>
                Showing {first}–{first + data.items.length - 1} of {data.totalItems}
              </span>
              <div className="pager">
                <span>
                  Page {pageNumber} of {data.totalPages}
                </span>
                <Button small disabled={pageNumber <= 1} onClick={() => goToPage(pageNumber - 1)}>
                  <ChevronLeft size={16} aria-hidden />
                  Previous
                </Button>
                <Button small disabled={pageNumber >= data.totalPages} onClick={() => goToPage(pageNumber + 1)}>
                  Next
                  <ChevronRight size={16} aria-hidden />
                </Button>
              </div>
            </nav>
          </>
        )}
      </Card>
    </>
  );
}
