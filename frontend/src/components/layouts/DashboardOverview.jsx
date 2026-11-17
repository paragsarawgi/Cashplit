import GroupsRounded from "@mui/icons-material/GroupsRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Link } from "react-router";
import { formatCurrency } from "../../utils/billCalculations";
import "./DashboardOverview.css";

const formatDate = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(new Date(value));

function DashboardOverview({ dashboard }) {
  const sections = [
    {
      key: "billSplits",
      title: "Saved BillSplits",
      description: "Your saved one-off calculations.",
      icon: ReceiptLongRounded,
      records: dashboard.billSplits,
      empty: "Save a BillSplit to keep the calculation for later.",
      action: "/billsplit",
      actionLabel: "Create BillSplit",
    },
    {
      key: "groups",
      title: "My GroupSplits",
      description: "Groups you created and their recorded expenses.",
      icon: GroupsRounded,
      records: dashboard.groups,
      empty: "Create a GroupSplit to track shared expenses.",
      action: "/groupsplit",
      actionLabel: "Create GroupSplit",
    },
    {
      key: "trips",
      title: "My TripSplits",
      description: "Trips you created or joined.",
      icon: FlightTakeoffRounded,
      records: dashboard.trips,
      empty: "TripSplit records will appear here when available.",
      action: "/tripsplit",
      actionLabel: "Open TripSplit",
    },
  ];

  return (
    <div className="dashboard-overview">
      {sections.map(({ key, title, description, icon: Icon, records, empty, action, actionLabel }) => (
        <section className="overview-section" key={key}>
          <div className="overview-section__header">
            <div className="overview-section__title">
              <span className="dashboard-section-icon" aria-hidden="true">
                <Icon />
              </span>
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
            </div>
            <Link className="overview-section__action" to={action}>
              {actionLabel}
              <ArrowForwardRounded />
            </Link>
          </div>

          {records.length > 0 ? (
            <div className="overview-records">
              {records.map((record) => (
                <article className="overview-record" key={record._id}>
                  <div>
                    <h3>{record.title || record.name}</h3>
                    <p>
                      {key === "billSplits"
                        ? `${record.participants.length} participants · ${record.splitMode} split`
                        : `${record.memberCount} participants · ${record.expenseCount} expenses`}
                    </p>
                  </div>
                  <strong>{formatCurrency(record.totalPaise)}</strong>
                  <div className="overview-record__footer">
                    <span>{formatDate(record.updatedAt || record.createdAt)}</span>
                    <Link to={key === "billSplits" ? `/billsplit/${record._id}` : key === "groups" ? `/groupsplit/${record._id}` : "/tripsplit"}>
                      Open
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="overview-empty-state">
              <p>{empty}</p>
              <Link className="overview-empty-state__link" to={action}>
                {actionLabel}
                <ArrowForwardRounded />
              </Link>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

export default DashboardOverview;
