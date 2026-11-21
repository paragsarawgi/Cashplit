import { useEffect, useMemo, useState } from "react";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import FlightTakeoffRounded from "@mui/icons-material/FlightTakeoffRounded";
import ReceiptLongRounded from "@mui/icons-material/ReceiptLongRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import AccessTimeRounded from "@mui/icons-material/AccessTimeRounded";
import { Link } from "react-router";
import { formatCurrency } from "../../utils/billCalculations";
import API_BASE_URL from "../../config/api";
import "./DashboardOverview.css";
const formatDate = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(date);
};
const getRecordDate = (record) =>
  new Date(record.updatedAt || record.createdAt || 0).getTime();
const getParticipantNames = (record) => {
  const participants = record.participants || record.members || [];
  const names = participants
    .map((participant) => {
      if (typeof participant === "string") return participant;
      if (!participant) return "";
      return (
        participant.name ||
        participant.participantName ||
        participant.fullName ||
        participant.displayName ||
        participant.username ||
        participant.user?.name ||
        participant.user?.fullName ||
        participant.user?.username ||
        ""
      );
    })
    .filter(Boolean);
  if (names.length <= 2) return names.join(", ") || "No participants";
  return `${names.slice(0, 2).join(", ")} +${names.length - 2} others`;
};
const getRecordDetails = (_type, record) => getParticipantNames(record);
const activityConfig = {
  billSplits: {
    label: "BillSplit",
    icon: ReceiptLongRounded,
    route: "/billsplit",
    getTitle: (record) => record.title || "Saved BillSplit",
  },
  groups: {
    label: "GroupSplit",
    icon: GroupsRounded,
    route: "/groupsplit",
    getTitle: (record) => record.title || record.name || "Untitled Group",
  },
  trips: {
    label: "TripSplit",
    icon: FlightTakeoffRounded,
    route: "/tripsplit",
    getTitle: (record) => record.title || record.name || "Untitled Trip",
  },
};
function DashboardOverview({ dashboard }) {
  const [records, setRecords] = useState(dashboard);
  const [deleteError, setDeleteError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  useEffect(() => {
    setRecords(dashboard);
  }, [dashboard]);
  const sections = [
    {
      key: "groups",
      title: "GroupSplit History",
      description: "Groups you created and their recorded expenses.",
      icon: GroupsRounded,
      records: records.groups || [],
      empty: "No GroupSplits created.",
      action: "/groupsplit",
    },
    {
      key: "trips",
      title: "TripSplit History",
      description: "Trips you created or joined.",
      icon: FlightTakeoffRounded,
      records: records.trips || [],
      empty: "No TripSplits created.",
      action: "/tripsplit",
    },
    {
      key: "billSplits",
      title: "BillSplit History",
      description: "Your saved one-off bill calculations.",
      icon: ReceiptLongRounded,
      records: records.billSplits || [],
      empty: "No BillSplits created.",
      action: "/billsplit",
    },
  ];
  // Combine all records and sort them by their latest activity.
  const recentActivities = useMemo(() => {
    return [
      ...(records.billSplits || []).map((record) => ({
        ...record,
        activityType: "billSplits",
      })),
      ...(records.groups || []).map((record) => ({
        ...record,
        activityType: "groups",
      })),
      ...(records.trips || []).map((record) => ({
        ...record,
        activityType: "trips",
      })),
    ]
      .sort((a, b) => getRecordDate(b) - getRecordDate(a))
      .slice(0, 15);
  }, [records]);
  // Delete a record from the database.
  const handleDelete = async (type, record) => {
    const config = activityConfig[type];
    const confirmed = window.confirm(
      `Are you sure you want to delete "${
        config.getTitle(record)
      }"? This action cannot be undone.`
    );
    if (!confirmed) return;
    const resourcePaths = {
      billSplits: "billsplits",
      groups: "groups",
      trips: "trips",
    };
    setDeletingId(record._id);
    setDeleteError("");
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/${resourcePaths[type]}/${record._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Unable to delete this record.");
      }
      // Update the dashboard only after successful deletion.
      setRecords((previous) => ({
        ...previous,
        [type]: previous[type].filter(
          (item) => item._id !== record._id
        ),
      }));
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeletingId(null);
    }
  };
  // Render an individual recent activity.
  const renderActivity = (activity, featured = false) => {
    const config = activityConfig[activity.activityType];
    const Icon = config.icon;
    const detailPath =
      activity.activityType === "billSplits"
        ? `/billsplit/${activity._id}`
        : activity.activityType === "groups"
          ? `/groupsplit/${activity._id}`
          : `/tripsplit/${activity._id}`;
    return (
      <article
        className={`recent-activity ${
          featured ? "recent-activity--featured" : ""
        }`}
        key={`${activity.activityType}-${activity._id}`}
      >
        <div className="recent-activity__top">
          <span className="recent-activity__icon">
            <Icon />
          </span>
          <span className="recent-activity__type">
            {config.label}
          </span>
        </div>
        <div className="recent-activity__content">
          <h3>{config.getTitle(activity)}</h3>
          <p>{getRecordDetails(activity.activityType, activity)}</p>
          <strong>
            {formatCurrency(activity.totalPaise || 0)}
          </strong>
        </div>
        <div className="recent-activity__footer">
          <span>
            <AccessTimeRounded />
            {formatDate(activity.updatedAt || activity.createdAt)}
          </span>
          <Link to={detailPath}>
            View details
            <ArrowForwardRounded />
          </Link>
        </div>
      </article>
    );
  };
  // Keep the latest activity separate.
  const featuredActivity = recentActivities[0];
  // Arrange remaining activities in vertical pairs.
  const activityGroups = [];
  for (let i = 1; i < recentActivities.length; i += 2) {
    activityGroups.push(recentActivities.slice(i, i + 2));
  }
  return (
    <div className="dashboard-overview">
      {/* Recent Activities */}
      <section className="recent-activities-section">
        <div className="overview-section__header">
          <div className="overview-section__title">
            <span className="dashboard-section-icon">
              <AccessTimeRounded />
            </span>
            <div>
              <h2>Recent Splits</h2>
              <p>Your latest activity across Cashplit.</p>
            </div>
          </div>
        </div>
        {featuredActivity ? (
          <div className="recent-activities-scroll">
            {renderActivity(featuredActivity, true)}
            {activityGroups.map((group, index) => (
              <div
                className="recent-activity-stack"
                key={`activity-stack-${index}`}
              >
                {group.map((activity) =>
                  renderActivity(activity)
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="overview-empty-state">
            <p>No recent activities yet. Start by creating your first split!</p>
          </div>
        )}
      </section>
      {deleteError && (
        <p
          className="dashboard-feedback dashboard-feedback--error"
          role="alert"
        >
          {deleteError}
        </p>
      )}
      {/* Individual History Sections */}
      {sections.map(
        ({
          key,
          title,
          description,
          icon: Icon,
          records: sectionRecords,
          empty,
          action,
        }) => (
          <section className="overview-section" key={key}>
            <div className="overview-section__header">
              <div className="overview-section__title">
                <span className="dashboard-section-icon">
                  <Icon />
                </span>
                <div>
                  <h2>{title}</h2>
                  <p>{description}</p>
                </div>
              </div>
              <Link
                className="overview-section__add"
                to={action}
                aria-label={`Create ${key === "groups" ? "GroupSplit" : key === "trips" ? "TripSplit" : "BillSplit"}`}
                title={`Create ${key === "groups" ? "GroupSplit" : key === "trips" ? "TripSplit" : "BillSplit"}`}
              >
                <AddRounded />
              </Link>
            </div>
            {sectionRecords.length > 0 ? (
              <div className="overview-records">
                {sectionRecords.map((record) => (
                  <article
                    className="overview-record"
                    key={record._id}
                  >
                    <div className="overview-record__main">
                      <div className="overview-record__details">
                        <h3>
                          {activityConfig[key].getTitle(record)}
                        </h3>
                        <p>{getRecordDetails(key, record)}</p>
                      </div>
                      <button
                        type="button"
                        className="overview-record__delete"
                        aria-label={`Delete ${activityConfig[key].getTitle(record)}`}
                        title="Delete record"
                        disabled={deletingId === record._id}
                        onClick={() => handleDelete(key, record)}
                      >
                        <DeleteOutlineRounded />
                      </button>
                    </div>
                    <strong className="overview-record__amount">
                      {formatCurrency(record.totalPaise || 0)}
                    </strong>
                    <div className="overview-record__footer">
                      <span>
                        {formatDate(record.updatedAt || record.createdAt)}
                      </span>
                      <Link
                        to={
                          key === "billSplits"
                            ? `/billsplit/${record._id}`
                            : key === "groups"
                              ? `/groupsplit/${record._id}`
                              : `/tripsplit/${record._id}`
                        }
                      >
                        Open
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="overview-empty-state overview-empty-state--compact">
                <p>{empty}</p>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
}
export default DashboardOverview;
