import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  Text,
  Table,
  Badge,
  Button,
  Group,
  Modal,
  TextInput,
  Select,
  PasswordInput,
  ActionIcon,
  Tooltip,
  Switch,
  ScrollArea,
  MultiSelect,
  Collapse,
  Avatar,
  NavLink,
  SimpleGrid,
  Loader,
  Textarea,
  CopyButton,
  Divider,
  FileButton,
  Checkbox,
  Autocomplete,
  TagsInput,
  Skeleton,
  Pagination,
  Alert,
  Stack,
  Anchor,
  Code,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconUsers,
  IconSearch,
  IconShieldLock,
  IconPlus,
  IconEdit,
  IconTrash,
  IconArrowLeft,
  IconKey,
  IconCheck,
  IconFileText,
  IconAlertTriangle,
  IconRefresh,
  IconSparkles,
  IconX,
  IconRobot,
  IconCopy,
  IconChevronRight,
  IconSettings,
  IconChartBar,
  IconActivity,
  IconClock,
  IconDatabase,
  IconUserCheck,
  IconPencilBolt,
  IconBolt,
  IconLock,
  IconWand,
  IconClipboardCheck,
  IconMail,
  IconDownload,
  IconUpload,
  IconAdjustments,
  IconPlugConnected,
} from "@tabler/icons-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../../store";
import { api } from "../../utils/api-client";
import { notifyError } from "../../utils/notify-error";
import { copyToClipboard } from "../../utils/clipboard";
import { generatePassword } from "../../utils/password";
import { MCP_SETUP_PATH } from "../../utils/mcp-setup";
import { downloadTextFile } from "../../utils/download-file";
import {
  envColor,
  isProductionEnv,
  useEnvironments,
  withSavedEnvs,
  envPickerOptions,
} from "../../utils/environments";
import type {
  User,
  PhiFieldRule,
  MaskingType,
  AiChatLogEntry,
  AppSettingView,
  ConnectionAdminView,
} from "../../types";
import type { ConnectionInput } from "../../utils/api-client";
import { loadAppConfig, loadConnections } from "../../utils/app-config";
import { BASE_PATH } from "../../utils/base-path";
import { settingBool } from "../../utils/setting-bool";
import { useListFilter } from "../../utils/use-list-filter";
import {
  parseConnectionsJson,
  runLimited,
} from "../../utils/connection-import";
import { useDebouncedValue } from "@mantine/hooks";

// ── PHI Field Icons ──
const FIELD_ICONS: Record<string, string> = {
  "*firstName*": "👤",
  "*lastName*": "👤",
  "*middleName*": "👤",
  "*preferredName*": "👤",
  "*dateOfBirth*": "🎂",
  "*date_of_birth*": "🎂",
  "*dob*": "🎂",
  "*email*": "✉️",
  "*phone*": "📞",
  "*addressLine1*": "🏠",
  "*addressLine2*": "🏠",
  "*zipCode*": "🏠",
  "*memberId*": "💳",
  "*policyNumber*": "💳",
  "*ethnicity*": "🧬",
};

function getIcon(pattern: string): string {
  return FIELD_ICONS[pattern] || "🔐";
}

const SETTINGS_SECTIONS = [
  {
    value: "analytics",
    label: "Analytics",
    icon: IconChartBar,
    desc: "Usage, adoption & activity trends",
  },
  {
    value: "users",
    label: "User Management",
    icon: IconUsers,
    desc: "People, roles & environment access",
  },
  {
    value: "connections",
    label: "Connections",
    icon: IconDatabase,
    desc: "Target databases & their environments",
  },
  {
    value: "general",
    label: "Branding & Limits",
    icon: IconAdjustments,
    desc: "App name, logos, query & session limits",
  },
  {
    value: "write",
    label: "Write Mode",
    icon: IconPencilBolt,
    desc: "Write feature toggle & per-environment policy",
  },
  {
    value: "phi",
    label: "PHI Tokenization",
    icon: IconShieldLock,
    desc: "Field masking & de-tokenization rules",
  },
  {
    value: "audit",
    label: "Audit Log",
    icon: IconFileText,
    desc: "Access & query history",
  },
  {
    value: "azure",
    label: "Azure OpenAI",
    icon: IconSparkles,
    desc: "AI provider connection & context",
  },
  {
    value: "ai-log",
    label: "AI Chat Log",
    icon: IconRobot,
    desc: "AI query generation history",
  },
] as const;

export function SettingsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") || SETTINGS_SECTIONS[0].value;
  const user = useStore((s) => s.user);
  const active =
    SETTINGS_SECTIONS.find((s) => s.value === activeTab) ||
    SETTINGS_SECTIONS[0];

  return (
    <div
      style={{
        display: "flex",
        flex: 1,
        height: "100%",
        minWidth: 0,
        overflow: "hidden",
      }}
    >
      {/* ── Sidebar ── */}
      <aside
        style={{
          width: 264,
          flexShrink: 0,
          borderRight: "1px solid var(--border)",
          background: "var(--surface)",
          display: "flex",
          flexDirection: "column",
          overflow: "auto",
        }}
      >
        <div style={{ padding: "18px 16px 10px" }}>
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            leftSection={<IconArrowLeft size={14} />}
            onClick={() => navigate("/")}
            mb="md"
            px={8}
          >
            Back to queries
          </Button>
          <Group gap={8} px={8} mb={2} wrap="nowrap">
            <IconSettings size={20} color="var(--accent)" />
            <Text fw={700} size="lg" c="var(--text)">
              Settings
            </Text>
          </Group>
          <Text size="xs" c="dimmed" px={8}>
            Admin &amp; configuration
          </Text>
        </div>

        <div style={{ padding: "6px 10px 16px" }}>
          {SETTINGS_SECTIONS.map((s) => {
            const Icon = s.icon;
            return (
              <NavLink
                key={s.value}
                active={s.value === activeTab}
                label={s.label}
                description={s.desc}
                leftSection={<Icon size={18} />}
                onClick={() => setSearchParams({ tab: s.value })}
                variant="light"
                style={{ borderRadius: "var(--radius-md)", marginBottom: 2 }}
              />
            );
          })}
        </div>
      </aside>

      {/* ── Content ── */}
      <main
        style={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
          <div
            style={{ maxWidth: 1180, margin: "0 auto", padding: "28px 32px" }}
          >
            <Text fw={700} size="xl" mb={2} c="var(--text)">
              {active.label}
            </Text>
            <Text size="sm" c="dimmed" mb="lg">
              {active.desc}
            </Text>

            {activeTab === "analytics" && <AnalyticsTab />}
            {activeTab === "users" && (
              <UserManagementTab currentUserId={user?.id || ""} />
            )}
            {activeTab === "connections" && <ConnectionsTab />}
            {activeTab === "general" && (
              <RuntimeSettingsForm groups={["branding", "limits"]} />
            )}
            {activeTab === "write" && <WriteModeTab />}
            {activeTab === "phi" && <PhiManagementTab />}
            {activeTab === "audit" && <AuditLogTab />}
            {activeTab === "azure" && <AzureOpenAiTab />}
            {activeTab === "ai-log" && <AiChatLogTab />}
          </div>
        </div>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════
// ── Analytics Tab ──
// ═══════════════════════════════════════

interface Analytics {
  generatedAt: string;
  totals: {
    totalUsers: number;
    activeUsers: number;
    neverLoggedIn: number;
    queriesToday: number;
    queries30d: number;
    queriesTotal: number;
    dauToday: number;
    wau: number;
    mau: number;
    phiUnmask30d: number;
    phiDenied30d: number;
    errors30d: number;
    exports30d: number;
    avgLatencyMs: number;
    totalRows30d: number;
    aiGenerations30d: number;
    aiSuccess30d: number;
    aiTokens30d: number;
    savedQueries: number;
  };
  capabilityDistribution: { capability: string; count: number }[];
  daily: {
    date: string;
    queries: number;
    activeUsers: number;
    aiQueries: number;
  }[];
  actionBreakdown: { action: string; count: number }[];
  topUsers: { email: string; queries: number; lastActive: string }[];
  byConnection: { connectionId: string; count: number }[];
}

interface ConnectionStatusRow {
  id: string;
  name: string;
  env: string;
  type: string;
  database: string;
  live: boolean;
  totalSockets?: number;
  idleSockets?: number;
  lastUsedAt?: string;
}

function fmtNum(n: number): string {
  return (n ?? 0).toLocaleString();
}

function fmtDay(iso: string): string {
  // iso = YYYY-MM-DD (UTC). Render as "Jun 5"
  const [, m, d] = iso.split("-").map(Number);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${months[m - 1]} ${d}`;
}

function StatCard({
  label,
  value,
  sub,
  icon,
  accent = "primary",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: ReactNode;
  accent?: string;
}) {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        padding: "16px 18px",
        display: "flex",
        flexDirection: "column",
        gap: 6,
      }}
    >
      <Group justify="space-between" wrap="nowrap" align="flex-start">
        <Text
          size="xs"
          c="dimmed"
          fw={600}
          tt="uppercase"
          style={{ letterSpacing: 0.3 }}
        >
          {label}
        </Text>
        <div
          style={{
            color: `var(--mantine-color-${accent}-light-color)`,
            display: "flex",
            opacity: 0.85,
          }}
        >
          {icon}
        </div>
      </Group>
      <Text fw={700} style={{ fontSize: 28, lineHeight: 1.1 }} c="var(--text)">
        {value}
      </Text>
      {sub && (
        <Text size="xs" c="dimmed">
          {sub}
        </Text>
      )}
    </div>
  );
}

function BarChart({
  data,
  color,
  label,
}: {
  data: { date: string; value: number }[];
  color: string;
  label: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  // No days → no peak: a missing date would render as "Jan undefined".
  const peak = data.length
    ? data.reduce((a, b) => (b.value > a.value ? b : a))
    : null;
  return (
    <div>
      <Group justify="space-between" mb={10}>
        <Text size="sm" fw={600} c="var(--text)">
          {label}
        </Text>
        {peak && (
          <Text size="xs" c="dimmed">
            peak {fmtNum(peak.value)} · {fmtDay(peak.date)}
          </Text>
        )}
      </Group>
      <div
        style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 120 }}
      >
        {data.map((d) => (
          <Tooltip
            key={d.date}
            label={`${fmtDay(d.date)}: ${fmtNum(d.value)}`}
            withArrow
            openDelay={0}
          >
            <div
              style={{
                flex: 1,
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                cursor: "default",
              }}
            >
              <div
                style={{
                  height: `${(d.value / max) * 100}%`,
                  minHeight: d.value > 0 ? 3 : 0,
                  background: color,
                  borderRadius: "var(--radius-xs) var(--radius-xs) 0 0",
                  transition: "height .2s",
                }}
              />
            </div>
          </Tooltip>
        ))}
      </div>
      <Group justify="space-between" mt={6}>
        <Text size="10px" c="dimmed">
          {data.length ? fmtDay(data[0].date) : ""}
        </Text>
        <Text size="10px" c="dimmed">
          {data.length ? fmtDay(data[Math.floor(data.length / 2)].date) : ""}
        </Text>
        <Text size="10px" c="dimmed">
          {data.length ? fmtDay(data[data.length - 1].date) : ""}
        </Text>
      </Group>
    </div>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
        padding: 18,
      }}
    >
      {children}
    </div>
  );
}

function AnalyticsTab() {
  const [data, setData] = useState<Analytics | null>(null);
  const [connStatus, setConnStatus] = useState<ConnectionStatusRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadConnStatus = async () => {
    try {
      setConnStatus(await api.getConnectionStatus());
    } catch {
      // Non-fatal — the rest of the analytics still renders.
    }
  };

  const load = async () => {
    setLoading(true);
    try {
      const [d] = await Promise.all([api.getAnalytics(), loadConnStatus()]);
      setData(d);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setLoading(false);
    }
  };

  const disconnect = async (row: ConnectionStatusRow) => {
    try {
      await api.disconnectConnection(row.id);
      notifications.show({
        message: `Disconnected ${row.name}`,
        color: "teal",
      });
      await loadConnStatus();
    } catch (err: any) {
      notifyError(err, "Settings");
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading || !data) {
    return (
      <Group justify="center" py={80}>
        <Loader size="sm" />
        <Text size="sm" c="dimmed">
          Crunching usage data…
        </Text>
      </Group>
    );
  }

  const t = data.totals;
  const aiSuccessRate =
    t.aiGenerations30d > 0
      ? Math.round((t.aiSuccess30d / t.aiGenerations30d) * 100)
      : 0;
  const errorRate =
    t.queries30d + t.errors30d > 0
      ? Math.round((t.errors30d / (t.queries30d + t.errors30d)) * 100)
      : 0;
  const maxAction = Math.max(1, ...data.actionBreakdown.map((a) => a.count));
  const maxTopUser = Math.max(1, ...data.topUsers.map((u) => u.queries));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <Group justify="space-between">
        <Text size="xs" c="dimmed">
          Derived from users, audit log & AI logs · windows noted per metric
        </Text>
        <Button
          size="xs"
          variant="subtle"
          leftSection={<IconRefresh size={14} />}
          onClick={load}
        >
          Refresh
        </Button>
      </Group>

      {/* KPI cards */}
      <SimpleGrid cols={{ base: 1, xs: 2, sm: 3, md: 4 }} spacing="md">
        <StatCard
          label="Total users"
          value={fmtNum(t.totalUsers)}
          sub={`${fmtNum(t.activeUsers)} active in 30d`}
          icon={<IconUsers size={20} />}
          accent="primary"
        />
        <StatCard
          label="Active today"
          value={fmtNum(t.dauToday)}
          sub={`${fmtNum(t.wau)} this week · ${fmtNum(t.mau)} this month`}
          icon={<IconUserCheck size={20} />}
          accent="teal"
        />
        <StatCard
          label="Queries today"
          value={fmtNum(t.queriesToday)}
          sub={`${fmtNum(t.queries30d)} in 30d · ${fmtNum(t.queriesTotal)} all-time`}
          icon={<IconDatabase size={20} />}
          accent="blue"
        />
        <StatCard
          label="Avg query time"
          value={`${fmtNum(t.avgLatencyMs)} ms`}
          sub={`${fmtNum(t.totalRows30d)} rows returned (30d)`}
          icon={<IconClock size={20} />}
          accent="grape"
        />
        <StatCard
          label="AI generations"
          value={fmtNum(t.aiGenerations30d)}
          sub={`${aiSuccessRate}% success · ${fmtNum(t.aiTokens30d)} tokens (30d)`}
          icon={<IconSparkles size={20} />}
          accent="violet"
        />
        <StatCard
          label="PHI unmasks"
          value={fmtNum(t.phiUnmask30d)}
          sub={`${fmtNum(t.phiDenied30d)} denied (30d)`}
          icon={<IconShieldLock size={20} />}
          accent="orange"
        />
        <StatCard
          label="Query errors"
          value={fmtNum(t.errors30d)}
          sub={`${errorRate}% error rate (30d)`}
          icon={<IconActivity size={20} />}
          accent="red"
        />
        <StatCard
          label="Saved queries"
          value={fmtNum(t.savedQueries)}
          sub={`${fmtNum(t.neverLoggedIn)} users never logged in`}
          icon={<IconFileText size={20} />}
          accent="cyan"
        />
      </SimpleGrid>

      {/* Daily trend charts */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Panel>
          <BarChart
            label="Queries per day (30d)"
            color="var(--mantine-color-blue-filled)"
            data={data.daily.map((d) => ({ date: d.date, value: d.queries }))}
          />
        </Panel>
        <Panel>
          <BarChart
            label="Daily active users (30d)"
            color="var(--mantine-color-teal-filled)"
            data={data.daily.map((d) => ({
              date: d.date,
              value: d.activeUsers,
            }))}
          />
        </Panel>
        <Panel>
          <BarChart
            label="AI generations per day (30d)"
            color="var(--mantine-color-violet-filled)"
            data={data.daily.map((d) => ({ date: d.date, value: d.aiQueries }))}
          />
        </Panel>

        {/* Activity breakdown */}
        <Panel>
          <Text size="sm" fw={600} c="var(--text)" mb={12}>
            Activity breakdown (30d)
          </Text>
          {data.actionBreakdown.length === 0 && (
            <Text size="xs" c="dimmed">
              No activity yet
            </Text>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {data.actionBreakdown.map((a) => (
              <div key={a.action}>
                <Group justify="space-between" mb={3}>
                  <Badge
                    size="sm"
                    radius="sm"
                    variant="light"
                    color={ACTION_COLORS[a.action] || "gray"}
                    style={{ overflow: "visible" }}
                  >
                    {ACTION_LABELS[a.action] || a.action}
                  </Badge>
                  <Text size="xs" fw={600} c="var(--text)">
                    {fmtNum(a.count)}
                  </Text>
                </Group>
                <div
                  style={{
                    height: 6,
                    background: "var(--surface2)",
                    borderRadius: "var(--radius-sm)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${(a.count / maxAction) * 100}%`,
                      background: `var(--mantine-color-${ACTION_COLORS[a.action] || "gray"}-filled)`,
                      borderRadius: "var(--radius-sm)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </SimpleGrid>

      {/* Top users + role distribution */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
        <Panel>
          <Text size="sm" fw={600} c="var(--text)" mb={12}>
            Top users by queries (30d)
          </Text>
          {data.topUsers.length === 0 && (
            <Text size="xs" c="dimmed">
              No query activity yet
            </Text>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {data.topUsers.map((u) => (
              <Group key={u.email} gap="sm" wrap="nowrap">
                <Avatar size={30} radius="xl" color="primary" variant="light">
                  {getInitials(u.email)}
                </Avatar>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Group justify="space-between" mb={3} wrap="nowrap">
                    <Text size="xs" fw={600} truncate>
                      {u.email}
                    </Text>
                    <Text size="xs" fw={700} c="var(--text)">
                      {fmtNum(u.queries)}
                    </Text>
                  </Group>
                  <div
                    style={{
                      height: 5,
                      background: "var(--surface2)",
                      borderRadius: "var(--radius-sm)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${(u.queries / maxTopUser) * 100}%`,
                        background: "var(--accent)",
                        borderRadius: "var(--radius-sm)",
                      }}
                    />
                  </div>
                </div>
              </Group>
            ))}
          </div>
        </Panel>

        <Panel>
          <Text size="sm" fw={600} c="var(--text)" mb={12}>
            Users by capability
          </Text>
          <Group gap="lg" mb="lg">
            {data.capabilityDistribution.map((r) => (
              <div key={r.capability}>
                <Text fw={700} style={{ fontSize: 24 }} c="var(--text)">
                  {fmtNum(r.count)}
                </Text>
                <Badge
                  size="sm"
                  radius="sm"
                  variant="light"
                  color={CAP_META[r.capability]?.color || "gray"}
                  style={{ overflow: "visible" }}
                >
                  {CAP_META[r.capability]?.label || r.capability}
                </Badge>
              </div>
            ))}
          </Group>

          <Text size="sm" fw={600} c="var(--text)" mb={12}>
            Queries by connection (30d)
          </Text>
          {data.byConnection.length === 0 && (
            <Text size="xs" c="dimmed">
              No queries yet
            </Text>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {data.byConnection.map((c) => (
              <Group key={c.connectionId} justify="space-between" wrap="nowrap">
                <Text size="xs" ff="monospace" c="dimmed" truncate>
                  {c.connectionId}
                </Text>
                <Text size="xs" fw={600} c="var(--text)">
                  {fmtNum(c.count)}
                </Text>
              </Group>
            ))}
          </div>
        </Panel>
      </SimpleGrid>

      {/* Live database connections */}
      <Panel>
        <Group justify="space-between" mb={12}>
          <Text size="sm" fw={600} c="var(--text)">
            Database connections
          </Text>
          <Text size="xs" c="dimmed">
            {connStatus.filter((c) => c.live).length} live · {connStatus.length}{" "}
            configured
          </Text>
        </Group>
        <Text size="xs" c="dimmed" mb={12}>
          Pools open on first use and idle sockets close after 60s. Disconnect
          force-closes a pool; it reconnects automatically on the next query.
        </Text>
        <ScrollArea.Autosize mah={360}>
          <Table verticalSpacing={6} horizontalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Connection</Table.Th>
                <Table.Th>Env</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Sockets</Table.Th>
                <Table.Th>Last used</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {[...connStatus]
                .sort(
                  (a, b) =>
                    Number(b.live) - Number(a.live) ||
                    a.name.localeCompare(b.name),
                )
                .map((c) => (
                  <Table.Tr key={c.id}>
                    <Table.Td>
                      <Group gap={8} wrap="nowrap">
                        <div
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "var(--radius-sm)",
                            flexShrink: 0,
                            background: c.live
                              ? "var(--success)"
                              : "var(--muted)",
                          }}
                        />
                        <Text size="xs" fw={600} truncate>
                          {c.name}
                        </Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        size="xs"
                        radius="sm"
                        variant="light"
                        color={envColor(c.env)}
                      >
                        {c.env}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" c="dimmed">
                        {c.type}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" c="dimmed">
                        {c.live
                          ? c.totalSockets != null
                            ? `${c.totalSockets} open · ${c.idleSockets ?? 0} idle`
                            : "connected"
                          : "—"}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" c="dimmed">
                        {c.lastUsedAt
                          ? new Date(c.lastUsedAt).toLocaleString()
                          : "—"}
                      </Text>
                    </Table.Td>
                    <Table.Td align="right">
                      {c.live && (
                        <Button
                          size="compact-xs"
                          variant="default"
                          color="red"
                          onClick={() => disconnect(c)}
                          style={{
                            color: "var(--error)",
                            borderColor: "var(--error)",
                          }}
                        >
                          Disconnect
                        </Button>
                      )}
                    </Table.Td>
                  </Table.Tr>
                ))}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Panel>
    </div>
  );
}

// ═══════════════════════════════════════
// ── User Management Tab ──
// ═══════════════════════════════════════

function UserManagementTab({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const emailDomain = useStore((s) => s.config.emailDomain);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [resetPwUser, setResetPwUser] = useState<User | null>(null);
  const [credentials, setCredentials] = useState<CredentialInfo | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await api.getUsers();
      setUsers(data);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const {
    query: search,
    setQuery: setSearch,
    page: userPage,
    setPage: setUserPage,
    pageItems: visibleUsers,
    total: userMatches,
    totalPages: userPages,
  } = useListFilter(users, (u) =>
    [
      u.displayName,
      u.email,
      u.username,
      ...(u.allowedEnvironments ?? []),
      ...(u.unmaskEnvironments ?? []),
      ...(u.writeEnvironments ?? []),
      ...(u.approveEnvironments ?? []),
      ...(u.jobEnvironments ?? []),
    ].join(" "),
  );

  return (
    <>
      <Group justify="space-between" mb="md">
        <Text fw={600} size="sm" c="var(--text)">
          {search.trim() ? `${userMatches} of ${users.length}` : users.length}{" "}
          user{users.length !== 1 ? "s" : ""}
        </Text>
        <TextInput
          size="xs"
          placeholder="Search name, email or environment"
          aria-label="Search users"
          type="search"
          leftSection={<IconSearch size={14} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          style={{ flex: 1, maxWidth: 320 }}
        />
        <Button
          size="xs"
          leftSection={<IconPlus size={14} />}
          onClick={() => setAddModalOpen(true)}
        >
          Add User
        </Button>
      </Group>

      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
        }}
      >
        <Table
          highlightOnHover
          verticalSpacing="sm"
          horizontalSpacing="lg"
          layout="fixed"
        >
          <Table.Thead style={{ background: "var(--surface2)" }}>
            <Table.Tr>
              <Table.Th style={{ width: "26%" }}>User</Table.Th>
              <Table.Th>Capabilities</Table.Th>
              <Table.Th style={{ width: 110 }}>Last Login</Table.Th>
              <Table.Th style={{ width: 120, textAlign: "right" }}>
                Actions
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {visibleUsers.map((u) => (
              <Table.Tr key={u.id}>
                <Table.Td>
                  <Group gap="sm" wrap="nowrap">
                    <Avatar
                      size={34}
                      radius="xl"
                      color={u.isAdmin ? "red" : "primary"}
                      variant="light"
                    >
                      {getInitials(u.displayName)}
                    </Avatar>
                    <div style={{ minWidth: 0 }}>
                      <Text fw={600} size="sm" truncate>
                        {u.displayName}
                        {u.id === currentUserId && (
                          <Text component="span" size="xs" c="dimmed" fw={400}>
                            {" "}
                            (you)
                          </Text>
                        )}
                      </Text>
                      <Text size="xs" ff="monospace" c="dimmed" truncate>
                        {u.email || u.username}
                      </Text>
                    </div>
                  </Group>
                </Table.Td>
                <Table.Td>
                  <UserCapabilities user={u} />
                </Table.Td>
                <Table.Td>
                  <Text size="xs" c="dimmed">
                    {u.lastLogin
                      ? new Date(u.lastLogin).toLocaleDateString()
                      : "Never"}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Group gap={2} justify="flex-end" wrap="nowrap">
                    <Tooltip label="Edit role">
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        size="sm"
                        onClick={() => setEditUser(u)}
                      >
                        <IconEdit size={15} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Reset password">
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        size="sm"
                        onClick={() => setResetPwUser(u)}
                      >
                        <IconKey size={15} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip
                      label={
                        u.id === currentUserId
                          ? "Cannot delete yourself"
                          : "Delete user"
                      }
                    >
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        size="sm"
                        disabled={u.id === currentUserId}
                        onClick={() => setDeleteUser(u)}
                      >
                        <IconTrash size={15} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
            {userMatches === 0 && !loading && (
              <Table.Tr>
                <Table.Td colSpan={4}>
                  <Text ta="center" c="dimmed" py="lg">
                    {search.trim()
                      ? `No user matches "${search.trim()}"`
                      : "No users found"}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </div>
      {userPages > 1 && (
        <Pagination
          size="xs"
          mt="sm"
          total={userPages}
          value={userPage}
          onChange={setUserPage}
        />
      )}

      {/* Add User Modal */}
      <AddUserModal
        opened={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={() => {
          setSearch(""); // a new user that misses the query would look like it wasn't saved
          loadUsers();
        }}
        onCreated={setCredentials}
        emailDomain={emailDomain}
      />

      {/* Edit User Modal */}
      <EditUserModal
        user={editUser}
        onClose={() => setEditUser(null)}
        onSuccess={loadUsers}
      />

      {/* Delete Confirmation */}
      <DeleteUserModal
        user={deleteUser}
        onClose={() => setDeleteUser(null)}
        onSuccess={loadUsers}
      />

      {/* Reset Password Modal */}
      <ResetPasswordModal
        user={resetPwUser}
        onClose={() => setResetPwUser(null)}
        onReset={setCredentials}
      />

      {/* Credentials handoff popup (after create / reset) */}
      <CredentialsModal
        info={credentials}
        onClose={() => setCredentials(null)}
      />
    </>
  );
}

const CAP_META: Record<string, { label: string; color: string }> = {
  admin: { label: "Admin", color: "red" },
  read: { label: "Read", color: "blue" },
  unmask_phi: { label: "Unmask PHI", color: "orange" },
  write: { label: "Write", color: "grape" },
  approve: { label: "Approve", color: "teal" },
  jobs: { label: "Change jobs", color: "indigo" },
};

/** Renders a user's capabilities as compact env-scoped badges. */
function UserCapabilities({ user }: { user: User }) {
  if (user.isAdmin) {
    return (
      <Badge
        size="sm"
        radius="sm"
        color="red"
        variant="filled"
        style={{ overflow: "visible" }}
      >
        Admin — full access
      </Badge>
    );
  }
  const rows: { key: string; envs: string[] }[] = [
    { key: "read", envs: user.allowedEnvironments || [] },
    { key: "unmask_phi", envs: user.unmaskEnvironments || [] },
    { key: "write", envs: user.writeEnvironments || [] },
    { key: "approve", envs: user.approveEnvironments || [] },
    { key: "jobs", envs: user.jobEnvironments || [] },
  ].filter((r) => r.envs.length > 0);

  if (rows.length === 0) {
    return (
      <Text size="xs" c="dimmed">
        No access
      </Text>
    );
  }
  return (
    <Group gap={6}>
      {rows.map((r) => (
        <Badge
          key={r.key}
          size="sm"
          radius="sm"
          variant="light"
          color={CAP_META[r.key].color}
          style={{ overflow: "visible" }}
        >
          {CAP_META[r.key].label}: {r.envs.join(" · ")}
        </Badge>
      ))}
    </Group>
  );
}

function getInitials(name: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function AddUserModal({
  opened,
  onClose,
  onSuccess,
  onCreated,
  emailDomain,
}: {
  opened: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onCreated: (info: CredentialInfo) => void;
  emailDomain: string | null;
}) {
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  // A new user gets no environment access at all — every capability is granted
  // explicitly by the admin creating them.
  const [readEnvs, setReadEnvs] = useState<string[]>([]);
  const [unmaskEnvs, setUnmaskEnvs] = useState<string[]>([]);
  const [writeEnvs, setWriteEnvs] = useState<string[]>([]);
  const [approveEnvs, setApproveEnvs] = useState<string[]>([]);
  const [jobEnvs, setJobEnvs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Pre-fill a strong password when the modal opens so onboarding is one step
  // shorter — the admin can still overwrite it or click Generate for a new one.
  useEffect(() => {
    if (opened && !password) setPassword(generatePassword());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened]);

  const handleSave = async () => {
    if (emailDomain) {
      if (!email.endsWith(`@${emailDomain}`)) {
        notifications.show({
          message: `Email must be a @${emailDomain} address`,
          color: "red",
        });
        return;
      }
    } else if (!email.includes("@")) {
      notifications.show({
        message: "A valid email address is required",
        color: "red",
      });
      return;
    }
    if (password.length < 8) {
      notifications.show({
        message: "Password must be at least 8 characters",
        color: "red",
      });
      return;
    }

    const resolvedName = displayName || email.split("@")[0];
    setSaving(true);
    try {
      await api.createUser({
        email,
        displayName: resolvedName,
        password,
        isAdmin,
        allowedEnvironments: readEnvs,
        unmaskEnvironments: unmaskEnvs,
        writeEnvironments: writeEnvs,
        approveEnvironments: approveEnvs,
        jobEnvironments: jobEnvs,
      });
      onClose();
      onSuccess();
      // Hand the plaintext to the credentials popup before we clear the form.
      onCreated({
        mode: "created",
        email,
        displayName: resolvedName,
        password,
      });
      setEmail("");
      setDisplayName("");
      setPassword("");
      setIsAdmin(false);
      setReadEnvs([]);
      setUnmaskEnvs([]);
      setWriteEnvs([]);
      setApproveEnvs([]);
      setJobEnvs([]);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Add User" size="md">
      <TextInput
        label="Email"
        placeholder={emailDomain ? `user@${emailDomain}` : "user@example.com"}
        value={email}
        onChange={(e) => setEmail(e.currentTarget.value)}
        mb="sm"
        description={
          emailDomain
            ? `Must be a @${emailDomain} address`
            : "Used as the login username"
        }
      />
      <TextInput
        label="Display Name"
        placeholder="Full name"
        value={displayName}
        onChange={(e) => setDisplayName(e.currentTarget.value)}
        mb="sm"
      />
      <CapabilityFields
        isAdmin={isAdmin}
        setIsAdmin={setIsAdmin}
        readEnvs={readEnvs}
        setReadEnvs={setReadEnvs}
        unmaskEnvs={unmaskEnvs}
        setUnmaskEnvs={setUnmaskEnvs}
        writeEnvs={writeEnvs}
        setWriteEnvs={setWriteEnvs}
        approveEnvs={approveEnvs}
        setApproveEnvs={setApproveEnvs}
        jobEnvs={jobEnvs}
        setJobEnvs={setJobEnvs}
      />
      <Group justify="space-between" align="center" mt="sm" mb={4}>
        <Text size="sm" fw={500}>
          Temporary Password
        </Text>
        <Button
          variant="subtle"
          size="compact-xs"
          leftSection={<IconWand size={13} />}
          onClick={() => setPassword(generatePassword())}
        >
          Generate
        </Button>
      </Group>
      <PasswordInput
        placeholder="At least 8 characters"
        description="You'll get a copyable message with these credentials after the user is created"
        value={password}
        onChange={(e) => setPassword(e.currentTarget.value)}
        mb="lg"
      />
      <Group justify="flex-end">
        <Button variant="subtle" color="gray" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          loading={saving}
          disabled={!email || !password}
        >
          Create User
        </Button>
      </Group>
    </Modal>
  );
}

interface SavedEnvLists {
  read: string[];
  unmask: string[];
  write: string[];
  approve: string[];
  jobs: string[];
}

/** Shared capability editor: Administrator toggle + five env-scoped multiselects. */
function CapabilityFields({
  isAdmin,
  setIsAdmin,
  readEnvs,
  setReadEnvs,
  unmaskEnvs,
  setUnmaskEnvs,
  writeEnvs,
  setWriteEnvs,
  approveEnvs,
  setApproveEnvs,
  jobEnvs,
  setJobEnvs,
  saved,
}: {
  /** The user's lists as stored — orphan envs in them stay pickable. */
  saved?: SavedEnvLists;
  isAdmin: boolean;
  setIsAdmin: (v: boolean) => void;
  readEnvs: string[];
  setReadEnvs: (v: string[]) => void;
  unmaskEnvs: string[];
  setUnmaskEnvs: (v: string[]) => void;
  writeEnvs: string[];
  setWriteEnvs: (v: string[]) => void;
  approveEnvs: string[];
  setApproveEnvs: (v: string[]) => void;
  jobEnvs: string[];
  setJobEnvs: (v: string[]) => void;
}) {
  const envOptions = useEnvironments();
  // From the lists as saved, not the form, so an orphan unticked by mistake
  // stays on offer until the edit is saved.
  const optionsFor = (list: keyof SavedEnvLists) =>
    envPickerOptions(envOptions, saved?.[list] ?? []);
  return (
    <>
      <div
        style={{
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-md)",
          padding: "10px 12px",
          marginBottom: isAdmin ? 4 : 10,
          background: "var(--surface2)",
        }}
      >
        <Switch
          label="Administrator"
          description="Full access to everything on every environment — implies all capabilities below."
          checked={isAdmin}
          onChange={(e) => setIsAdmin(e.currentTarget.checked)}
          color="red"
        />
      </div>
      {!isAdmin && (
        <>
          <MultiSelect
            label="Read environments"
            description="Run read queries in these environments"
            data={optionsFor("read")}
            value={readEnvs}
            onChange={setReadEnvs}
            mb="sm"
          />
          <MultiSelect
            label="Unmask PHI environments"
            description="De-tokenize PHI in these environments (still needs a reason on masked envs)"
            data={optionsFor("unmask")}
            value={unmaskEnvs}
            onChange={setUnmaskEnvs}
            mb="sm"
          />
          <MultiSelect
            label="Write environments"
            description="Author write requests (direct-policy envs run immediately)"
            data={optionsFor("write")}
            value={writeEnvs}
            onChange={setWriteEnvs}
            mb="sm"
          />
          <MultiSelect
            label="Approve environments"
            description="Approve others' write requests"
            data={optionsFor("approve")}
            value={approveEnvs}
            onChange={setApproveEnvs}
            mb="sm"
          />
          <MultiSelect
            label="Change-jobs environments"
            description="Raise requests that change scheduled jobs (SQL Server Agent, pg_cron) — approved like any write"
            data={optionsFor("jobs")}
            value={jobEnvs}
            onChange={setJobEnvs}
            mb="sm"
          />
        </>
      )}
    </>
  );
}

function EditUserModal({
  user,
  onClose,
  onSuccess,
}: {
  user: User | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [isAdmin, setIsAdmin] = useState(user?.isAdmin || false);
  const [readEnvs, setReadEnvs] = useState<string[]>(
    user?.allowedEnvironments || [],
  );
  const [unmaskEnvs, setUnmaskEnvs] = useState<string[]>(
    user?.unmaskEnvironments || [],
  );
  const [writeEnvs, setWriteEnvs] = useState<string[]>(
    user?.writeEnvironments || [],
  );
  const [approveEnvs, setApproveEnvs] = useState<string[]>(
    user?.approveEnvironments || [],
  );
  const [jobEnvs, setJobEnvs] = useState<string[]>(user?.jobEnvironments || []);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      setIsAdmin(user.isAdmin || false);
      setReadEnvs(user.allowedEnvironments || []);
      setUnmaskEnvs(user.unmaskEnvironments || []);
      setWriteEnvs(user.writeEnvironments || []);
      setApproveEnvs(user.approveEnvironments || []);
      setJobEnvs(user.jobEnvironments || []);
    }
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await api.updateUser(user.id, {
        displayName,
        isAdmin,
        allowedEnvironments: readEnvs,
        unmaskEnvironments: unmaskEnvs,
        writeEnvironments: writeEnvs,
        approveEnvironments: approveEnvs,
        jobEnvironments: jobEnvs,
      });
      notifications.show({ message: "User updated", color: "green" });
      onClose();
      onSuccess();
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal opened={!!user} onClose={onClose} title="Edit User" size="md">
      <TextInput
        label="Email"
        value={user?.email || user?.username || ""}
        disabled
        mb="sm"
        styles={{ input: { opacity: 0.6 } }}
      />
      <TextInput
        label="Display Name"
        value={displayName}
        onChange={(e) => setDisplayName(e.currentTarget.value)}
        mb="sm"
      />
      <CapabilityFields
        saved={
          user
            ? {
                read: user.allowedEnvironments || [],
                unmask: user.unmaskEnvironments || [],
                write: user.writeEnvironments || [],
                approve: user.approveEnvironments || [],
                jobs: user.jobEnvironments || [],
              }
            : undefined
        }
        isAdmin={isAdmin}
        setIsAdmin={setIsAdmin}
        readEnvs={readEnvs}
        setReadEnvs={setReadEnvs}
        unmaskEnvs={unmaskEnvs}
        setUnmaskEnvs={setUnmaskEnvs}
        writeEnvs={writeEnvs}
        setWriteEnvs={setWriteEnvs}
        approveEnvs={approveEnvs}
        setApproveEnvs={setApproveEnvs}
        jobEnvs={jobEnvs}
        setJobEnvs={setJobEnvs}
      />
      <Group justify="flex-end" mt="md">
        <Button variant="subtle" color="gray" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave} loading={saving}>
          Save
        </Button>
      </Group>
    </Modal>
  );
}

function DeleteUserModal({
  user,
  onClose,
  onSuccess,
}: {
  user: User | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      await api.deleteUser(user.id);
      notifications.show({ message: "User deleted", color: "green" });
      onClose();
      onSuccess();
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal opened={!!user} onClose={onClose} title="Delete User" size="sm">
      <Text size="sm" mb="lg">
        Are you sure you want to delete <strong>{user?.displayName}</strong> (
        {user?.email})? This action cannot be undone.
      </Text>
      <Group justify="flex-end">
        <Button variant="subtle" color="gray" onClick={onClose}>
          Cancel
        </Button>
        <Button color="red" onClick={handleDelete} loading={deleting}>
          Delete User
        </Button>
      </Group>
    </Modal>
  );
}

function ResetPasswordModal({
  user,
  onClose,
  onReset,
}: {
  user: User | null;
  onClose: () => void;
  onReset: (info: CredentialInfo) => void;
}) {
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  // Fresh password field each time a different user is selected.
  useEffect(() => {
    setNewPassword("");
  }, [user?.id]);

  const handleReset = async () => {
    if (!user || newPassword.length < 8) {
      notifications.show({
        message: "Password must be at least 8 characters",
        color: "red",
      });
      return;
    }
    setSaving(true);
    try {
      await api.resetUserPassword(user.id, newPassword);
      onClose();
      // Hand the plaintext to the credentials popup before clearing the field.
      onReset({
        mode: "reset",
        email: user.email || user.username,
        displayName: user.displayName,
        password: newPassword,
      });
      setNewPassword("");
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal opened={!!user} onClose={onClose} title="Reset Password" size="sm">
      <Text size="sm" mb="sm">
        Set a new password for <strong>{user?.displayName}</strong>
      </Text>
      <Group justify="space-between" align="center" mb={4}>
        <Text size="sm" fw={500}>
          New Password
        </Text>
        <Button
          variant="subtle"
          size="compact-xs"
          leftSection={<IconWand size={13} />}
          onClick={() => setNewPassword(generatePassword())}
        >
          Generate
        </Button>
      </Group>
      <PasswordInput
        placeholder="At least 8 characters"
        description="You'll get a copyable message with the new credentials after resetting"
        value={newPassword}
        onChange={(e) => setNewPassword(e.currentTarget.value)}
        mb="lg"
      />
      <Group justify="flex-end">
        <Button variant="subtle" color="gray" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={handleReset}
          loading={saving}
          disabled={newPassword.length < 8}
        >
          Reset Password
        </Button>
      </Group>
    </Modal>
  );
}

// ═══════════════════════════════════════
// ── Credentials handoff (create / reset) ──
// ═══════════════════════════════════════

/** Plaintext credentials to hand to a user — only lives in the admin's browser. */
export interface CredentialInfo {
  mode: "created" | "reset";
  email: string;
  displayName: string;
  password: string;
}

/**
 * Build the formal onboarding / reset message an admin can forward verbatim.
 * The password is only ever knowable at create/reset time (the server stores a
 * hash), so we compose the message client-side from the value just submitted.
 */
function buildCredentialMessage(
  info: CredentialInfo,
  appName: string,
  loginUrl: string,
): string {
  const name = info.displayName?.trim() || info.email;
  const greeting = `Hi ${name},`;
  const intro =
    info.mode === "created"
      ? `You've been given access to ${appName}. Here are your sign-in details:`
      : `Your ${appName} password has been reset. Here are your updated sign-in details:`;
  const outro =
    info.mode === "created"
      ? `Please sign in and change your password from the Profile page after your first login. Let me know if you run into any trouble.`
      : `You can sign in with these right away. Let me know if you run into any trouble.`;

  return [
    greeting,
    "",
    intro,
    "",
    `  URL:      ${loginUrl}`,
    `  Username: ${info.email}`,
    `  Password: ${info.password}`,
    "",
    `To connect an AI agent (Claude Code / Claude Desktop) after you sign in: ${loginUrl}${MCP_SETUP_PATH}`,
    "",
    outro,
  ].join("\n");
}

/** A single labeled credential row with an inline copy button. */
function CredentialRow({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" wrap="nowrap" gap="sm">
      <div style={{ minWidth: 0 }}>
        <Text size="xs" c="dimmed" fw={600}>
          {label}
        </Text>
        <Text size="sm" ff="monospace" truncate>
          {value}
        </Text>
      </div>
      <Tooltip label={`Copy ${label.toLowerCase()}`}>
        <ActionIcon
          variant="subtle"
          color="gray"
          onClick={() => copyToClipboard(value, label)}
        >
          <IconCopy size={16} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}

/**
 * Post-create / post-reset popup. Shows the login URL, username and the
 * plaintext password with per-field copy buttons, plus a ready-to-forward
 * message the admin can copy in one click.
 */
function CredentialsModal({
  info,
  onClose,
}: {
  info: CredentialInfo | null;
  onClose: () => void;
}) {
  const appName = useStore((s) => s.config.appName);
  // The origin alone points at whatever owns the domain root, which under a
  // sub-path deployment is a different app entirely — and this URL is pasted
  // into the message a new user is sent to sign in with.
  const loginUrl = `${window.location.origin}${BASE_PATH}`;

  if (!info) return null;

  const message = buildCredentialMessage(info, appName, loginUrl);
  const title =
    info.mode === "created"
      ? "User created — share credentials"
      : "Password reset — share new credentials";

  return (
    <Modal opened={!!info} onClose={onClose} title={title} size="lg">
      <Text size="sm" c="dimmed" mb="md">
        {info.mode === "created" ? (
          <>
            <strong>{info.displayName}</strong> is ready to sign in. The
            password is shown only here — copy it now before closing.
          </>
        ) : (
          <>
            The password for <strong>{info.displayName}</strong> has been
            updated. It is shown only here — copy it now before closing.
          </>
        )}
      </Text>

      <div
        style={{
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          padding: "12px 14px",
          background: "var(--surface2)",
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <CredentialRow label="Login URL" value={loginUrl} />
        <Divider />
        <CredentialRow label="Username" value={info.email} />
        <Divider />
        <CredentialRow label="Password" value={info.password} />
      </div>

      <Text size="xs" c="dimmed" fw={600} mt="lg" mb={6}>
        Message to forward
      </Text>
      <Textarea
        value={message}
        readOnly
        autosize
        minRows={8}
        styles={{
          input: { fontFamily: "var(--mantine-font-family-monospace)" },
        }}
      />

      <Group justify="space-between" mt="lg">
        <CopyButton value={message}>
          {({ copied, copy }) => (
            <Button
              variant="light"
              color={copied ? "teal" : "primary"}
              leftSection={
                copied ? (
                  <IconClipboardCheck size={16} />
                ) : (
                  <IconMail size={16} />
                )
              }
              onClick={copy}
            >
              {copied ? "Message copied" : "Copy message"}
            </Button>
          )}
        </CopyButton>
        <Button onClick={onClose}>Done</Button>
      </Group>
    </Modal>
  );
}

// ═══════════════════════════════════════
// ── Write Mode Tab ──
// ═══════════════════════════════════════

function WriteModeTab() {
  const [enabled, setEnabled] = useState(true);
  const [directEnvs, setDirectEnvs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const p = await api.getWritePolicy();
      setEnabled(p.writeModeEnabled);
      setDirectEnvs(p.directEnvs);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const save = async (next: {
    writeModeEnabled?: boolean;
    directEnvs?: string[];
  }) => {
    setSaving(true);
    try {
      const p = await api.updateWritePolicy(next);
      setEnabled(p.writeModeEnabled);
      setDirectEnvs(p.directEnvs);
      notifications.show({ message: "Write policy updated", color: "green" });
    } catch (err: any) {
      notifyError(err, "Settings");
      load();
    } finally {
      setSaving(false);
    }
  };

  const toggleDirect = (env: string) => {
    // Production is locked to the two-person rule — it can never be direct-write.
    if (isProductionEnv(env)) {
      notifications.show({
        color: "red",
        title: `Not allowed for ${env}`,
        message: `${env} is a production environment, so it always requires the two-person rule — a second person must approve every write. It can't be set to direct-write.`,
      });
      return;
    }
    const next = directEnvs.includes(env)
      ? directEnvs.filter((e) => e !== env)
      : [...directEnvs, env];
    setDirectEnvs(next);
    save({ directEnvs: next });
  };

  const envOptions = useEnvironments();

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader size="sm" />
      </Group>
    );
  }

  return (
    <>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
          background: "color-mix(in srgb, var(--accent) 6%, transparent)",
          border:
            "1px solid color-mix(in srgb, var(--accent) 20%, transparent)",
          borderRadius: "var(--radius-lg)",
          padding: 16,
          marginBottom: 20,
        }}
      >
        <div style={{ fontSize: 24, flexShrink: 0 }}>✍️</div>
        <div>
          <Text fw={700} size="sm" c="var(--accent-text)" mb={4}>
            Write Mode &amp; Approvals
          </Text>
          <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
            Writes always run as a two-part request (a verify SELECT + a single
            DML statement) and are logged with who raised, who approved, and how
            many rows changed. On <strong>direct</strong> environments an
            authorized writer executes immediately; every other environment
            requires a second person to approve.
          </Text>
        </div>
      </div>

      <Group justify="space-between" mb="lg" style={{ maxWidth: 520 }}>
        <div>
          <Text fw={700} size="sm" c="var(--text)">
            Enable write mode
          </Text>
          <Text size="xs" c="dimmed">
            Master switch. When off, no write requests can be submitted or
            approved.
          </Text>
        </div>
        <Switch
          checked={enabled}
          onChange={(e) => save({ writeModeEnabled: e.currentTarget.checked })}
          disabled={saving}
          size="md"
          color="teal"
        />
      </Group>

      <Text fw={700} size="sm" c="var(--text)" mb="xs">
        Direct-write Environments
      </Text>
      <Text size="xs" c="dimmed" mb="sm">
        In these environments an authorized writer executes immediately (still
        logged). All other environments require approval by a second person.
      </Text>
      <Group gap={8} mb="lg">
        {withSavedEnvs(envOptions, directEnvs).map((env) => {
          const active = directEnvs.includes(env);
          const locked = isProductionEnv(env);
          const button = (
            <Button
              key={env}
              size="xs"
              variant={active && !locked ? "filled" : "outline"}
              color={locked ? "red" : active ? "green" : "gray"}
              onClick={() => toggleDirect(env)}
              loading={saving && !locked}
              leftSection={
                locked ? (
                  <IconLock size={12} />
                ) : active ? (
                  <IconBolt size={12} />
                ) : null
              }
              style={{
                minWidth: 84,
                ...(locked ? { cursor: "not-allowed", opacity: 0.85 } : {}),
              }}
            >
              {env}
              {!envOptions.includes(env) && (
                <Text span size="xs" c="dimmed" ml={4}>
                  (no connection)
                </Text>
              )}
            </Button>
          );
          return locked ? (
            <Tooltip
              key={env}
              label={`${env} is a production environment — it always requires two-person approval and can't be direct-write.`}
              withArrow
              multiline
              w={240}
            >
              {button}
            </Tooltip>
          ) : (
            button
          );
        })}
      </Group>
      <Text size="xs" c="dimmed">
        Grant users their <strong>Write</strong> and <strong>Approve</strong>{" "}
        environments individually in User Management.
      </Text>
    </>
  );
}

// ═══════════════════════════════════════
// ── PHI Management Tab ──
// ═══════════════════════════════════════

function PhiManagementTab() {
  const [rules, setRules] = useState<PhiFieldRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deleteRule, setDeleteRule] = useState<PhiFieldRule | null>(null);
  const {
    query: ruleQuery,
    setQuery: setRuleQuery,
    page: rulePage,
    setPage: setRulePage,
    pageItems: pageRules,
    total: ruleMatches,
    totalPages: rulePages,
  } = useListFilter(rules, (r) =>
    [r.pattern, r.maskingType, r.database, r.table].join(" "),
  );
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deleteAllLocked, setDeleteAllLocked] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [importing, setImporting] = useState(false);
  const importResetRef = useRef<() => void>(null);
  const [maskedEnvs, setMaskedEnvs] = useState<string[]>([]);
  const [envSaving, setEnvSaving] = useState(false);
  const envOptions = useEnvironments();
  const setConfig = useStore((s) => s.setConfig);
  const config = useStore((s) => s.config);

  const loadRules = async () => {
    setLoading(true);
    try {
      const data = await api.getPhiRules();
      setRules(data);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setLoading(false);
    }
  };

  const loadMaskedEnvs = async () => {
    try {
      const data = await api.getMaskedEnvironments();
      setMaskedEnvs(data.environments);
    } catch (err: any) {
      notifyError(err, "Settings");
    }
  };

  useEffect(() => {
    loadRules();
    loadMaskedEnvs();
  }, []);

  const toggleEnv = async (env: string) => {
    // Production PHI is always tokenized — it can't be removed from masking.
    if (isProductionEnv(env)) {
      notifications.show({
        color: "red",
        title: `${env} is always tokenized`,
        message: `${env} is a production environment, so its PHI stays masked at all times and can't be exposed here. Users with unmask rights can still de-tokenize individual queries with a logged reason.`,
      });
      return;
    }
    const next = maskedEnvs.includes(env)
      ? maskedEnvs.filter((e) => e !== env)
      : [...maskedEnvs, env];
    setMaskedEnvs(next);
    setEnvSaving(true);
    try {
      await api.updateMaskedEnvironments(next);
      setConfig({ ...config, phiMaskedEnvironments: next });
      notifications.show({
        message: "Masked environments updated",
        color: "green",
      });
    } catch (err: any) {
      notifyError(err, "Settings");
      setMaskedEnvs(maskedEnvs); // revert
    } finally {
      setEnvSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteRule) return;
    try {
      await api.deletePhiRule(deleteRule.id);
      notifications.show({ message: "Rule deleted", color: "green" });
      setDeleteRule(null);
      loadRules();
    } catch (err: any) {
      notifyError(err, "Settings");
    }
  };

  const handleExport = async () => {
    try {
      const csv = await api.exportPhiRules();
      downloadTextFile(
        `phi-rules-${new Date().toISOString().slice(0, 10)}.csv`,
        csv,
      );
    } catch (err: any) {
      notifyError(err, "Settings");
    }
  };

  const handleImport = async (file: File | null) => {
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const result = await api.importPhiRules(text);
      const applied = result.imported + result.updated;
      const parts = [
        `${result.imported} added`,
        ...(result.updated > 0 ? [`${result.updated} updated`] : []),
        ...(result.skipped > 0 ? [`${result.skipped} identical skipped`] : []),
      ];
      notifications.show({
        color: applied > 0 ? "green" : "blue",
        title: applied > 0 ? "Rules imported" : "No changes",
        message: parts.join(", "),
      });
      loadRules();
    } catch (err: any) {
      notifyError(err, "Settings", {
        title: "Import failed",
        autoClose: 10000,
      });
    } finally {
      setImporting(false);
      importResetRef.current?.();
    }
  };

  const closeDeleteAllModal = () => {
    setDeleteAllOpen(false);
    setDeleteAllLocked(false);
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const result = await api.deleteAllPhiRules(deleteAllLocked);
      notifications.show({
        color: "green",
        title: `${result.deleted} rule${result.deleted !== 1 ? "s" : ""} deleted`,
        message:
          result.kept > 0
            ? `${result.kept} locked rule${result.kept !== 1 ? "s" : ""} kept`
            : undefined,
      });
      closeDeleteAllModal();
      loadRules();
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setDeletingAll(false);
    }
  };

  const lockedCount = rules.filter((r) => r.alwaysMasked).length;
  const deleteCount = deleteAllLocked
    ? rules.length
    : rules.length - lockedCount;

  return (
    <>
      {/* Strategy Banner */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
          background: "color-mix(in srgb, var(--accent) 6%, transparent)",
          border:
            "1px solid color-mix(in srgb, var(--accent) 20%, transparent)",
          borderRadius: "var(--radius-lg)",
          padding: 16,
          marginBottom: 20,
        }}
      >
        <div style={{ fontSize: 24, flexShrink: 0 }}>🪙</div>
        <div>
          <Text fw={700} size="sm" c="var(--accent-text)" mb={4}>
            Tokenized Placeholder Strategy
          </Text>
          <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
            Real PHI is replaced at query time with deterministic tokens. The
            same patient always gets the same token — enabling joins and
            analytics without exposing data.
          </Text>
        </div>
      </div>

      {/* Masked Environments */}
      <Text fw={700} size="sm" c="var(--text)" mb="xs">
        Masked Environments
      </Text>
      <Text size="xs" c="dimmed" mb="sm">
        PHI fields are tokenized for connections in these environments. Users
        with{" "}
        <Badge size="xs" color="orange" variant="light">
          PHI VIEWER
        </Badge>{" "}
        or{" "}
        <Badge size="xs" color="red" variant="light">
          ADMIN
        </Badge>{" "}
        role can request de-tokenization with a logged reason.
      </Text>
      <Group gap={8} mb="lg">
        {withSavedEnvs(envOptions, maskedEnvs).map((env) => {
          const active = maskedEnvs.includes(env);
          const locked = isProductionEnv(env);
          const button = (
            <Button
              key={env}
              size="xs"
              variant={active ? "filled" : "outline"}
              color={envColor(env)}
              onClick={() => toggleEnv(env)}
              loading={envSaving && !locked}
              leftSection={
                locked ? (
                  <IconLock size={12} />
                ) : active ? (
                  <IconCheck size={12} />
                ) : null
              }
              style={{
                minWidth: 80,
                ...(locked ? { cursor: "not-allowed" } : {}),
              }}
            >
              {env}
              {!envOptions.includes(env) && (
                <Text span size="xs" c="dimmed" ml={4}>
                  (no connection)
                </Text>
              )}
            </Button>
          );
          return locked ? (
            <Tooltip
              key={env}
              label={`${env} is a production environment — its PHI is always tokenized and can't be exposed.`}
              withArrow
              multiline
              w={240}
            >
              {button}
            </Tooltip>
          ) : (
            button
          );
        })}
      </Group>

      <Group justify="space-between" mb="md">
        <Text fw={600} size="sm" c="var(--text)">
          {rules.length} tokenization rule{rules.length !== 1 ? "s" : ""}
        </Text>
        <Group gap={8}>
          <Tooltip label="Download all rules as CSV — also serves as the import template">
            <Button
              size="xs"
              variant="default"
              leftSection={<IconDownload size={14} />}
              onClick={handleExport}
            >
              Export CSV
            </Button>
          </Tooltip>
          <FileButton
            resetRef={importResetRef}
            onChange={handleImport}
            accept=".csv,text/csv"
          >
            {(props) => (
              <Tooltip label="Columns: pattern, maskingType, alwaysMasked, database, table. Existing rules are never duplicated.">
                <Button
                  {...props}
                  size="xs"
                  variant="default"
                  leftSection={<IconUpload size={14} />}
                  loading={importing}
                >
                  Import CSV
                </Button>
              </Tooltip>
            )}
          </FileButton>
          <Button
            size="xs"
            variant="outline"
            color="red"
            leftSection={<IconTrash size={14} />}
            onClick={() => setDeleteAllOpen(true)}
            disabled={rules.length === 0}
          >
            Delete All
          </Button>
          <Button
            size="xs"
            leftSection={<IconPlus size={14} />}
            onClick={() => setAddModalOpen(true)}
          >
            Add Rule
          </Button>
        </Group>
      </Group>

      <TextInput
        size="xs"
        mb="sm"
        placeholder="Search rules by pattern, masking type or scope"
        aria-label="Search PHI rules"
        leftSection={<IconSearch size={14} />}
        value={ruleQuery}
        onChange={(e) => setRuleQuery(e.currentTarget.value)}
        style={{ maxWidth: 320 }}
      />

      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
        }}
      >
        <ScrollArea>
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th style={{ width: 40 }}></Table.Th>
                <Table.Th>Pattern</Table.Th>
                <Table.Th>Masking Type</Table.Th>
                <Table.Th>Scope</Table.Th>
                <Table.Th>Lock</Table.Th>
                <Table.Th style={{ width: 80 }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {pageRules.map((rule) => (
                <Table.Tr key={rule.id}>
                  <Table.Td>
                    <span style={{ fontSize: 16 }}>
                      {getIcon(rule.pattern)}
                    </span>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={600}>
                      {rule.pattern.replace(/\*/g, "")}
                    </Text>
                    <Text size="xs" c="dimmed" ff="monospace">
                      {rule.pattern}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Badge
                      size="sm"
                      variant="light"
                      color="primary"
                      ff="monospace"
                    >
                      {rule.maskingType}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Text size="xs" c="dimmed">
                      {rule.database || rule.table
                        ? `${rule.database || "*"}.${rule.table || "*"}`
                        : "All databases"}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {rule.alwaysMasked && (
                      <Badge size="xs" color="red" variant="light">
                        LOCKED
                      </Badge>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Tooltip
                      label={
                        rule.alwaysMasked
                          ? "Locked rules cannot be deleted"
                          : "Delete rule"
                      }
                    >
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        size="sm"
                        disabled={rule.alwaysMasked}
                        onClick={() => setDeleteRule(rule)}
                      >
                        <IconTrash size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </Table.Td>
                </Table.Tr>
              ))}
              {ruleMatches === 0 && !loading && (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text ta="center" c="dimmed" py="lg">
                      {rules.length === 0
                        ? "No PHI rules configured"
                        : "No matches"}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea>
      </div>
      {rulePages > 1 && (
        <Pagination
          size="xs"
          mt="sm"
          total={rulePages}
          value={rulePage}
          onChange={setRulePage}
        />
      )}

      {/* Add Rule Modal */}
      <AddPhiRuleModal
        opened={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={loadRules}
      />

      {/* Delete Confirmation */}
      <Modal
        opened={!!deleteRule}
        onClose={() => setDeleteRule(null)}
        title="Delete PHI Rule"
        size="sm"
      >
        <Text size="sm" mb="lg">
          Delete the tokenization rule for pattern{" "}
          <strong>{deleteRule?.pattern}</strong>? Columns matching this pattern
          will no longer be masked.
        </Text>
        <Group justify="flex-end">
          <Button
            variant="subtle"
            color="gray"
            onClick={() => setDeleteRule(null)}
          >
            Cancel
          </Button>
          <Button color="red" onClick={handleDelete}>
            Delete Rule
          </Button>
        </Group>
      </Modal>

      {/* Delete All Confirmation */}
      <Modal
        opened={deleteAllOpen}
        onClose={closeDeleteAllModal}
        title="Delete All PHI Rules"
        size="sm"
      >
        <Text size="sm" mb="sm">
          Delete <strong>{deleteCount}</strong> of {rules.length} tokenization
          rule{rules.length !== 1 ? "s" : ""}? Columns matching these patterns
          will no longer be masked. This cannot be undone — consider exporting a
          CSV backup first.
        </Text>
        {deleteCount === rules.length && (
          <Text size="sm" c="red" fw={600} mb="sm">
            No rules will remain: query results will not be tokenized in any
            environment — including production — until new rules are added or
            imported.
          </Text>
        )}
        {lockedCount > 0 && (
          <Checkbox
            color="red"
            size="sm"
            mb="sm"
            label={`Also delete ${lockedCount} locked (always-masked) rule${lockedCount !== 1 ? "s" : ""}`}
            checked={deleteAllLocked}
            onChange={(e) => setDeleteAllLocked(e.currentTarget.checked)}
          />
        )}
        <Group justify="flex-end" mt="lg">
          <Button variant="subtle" color="gray" onClick={closeDeleteAllModal}>
            Cancel
          </Button>
          <Button
            color="red"
            onClick={handleDeleteAll}
            loading={deletingAll}
            disabled={deleteCount === 0}
          >
            Delete All Rules
          </Button>
        </Group>
      </Modal>
    </>
  );
}

function AddPhiRuleModal({
  opened,
  onClose,
  onSuccess,
}: {
  opened: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [pattern, setPattern] = useState("");
  const [maskingType, setMaskingType] = useState<string>("PARTIAL");
  const [alwaysMasked, setAlwaysMasked] = useState(false);
  const [database, setDatabase] = useState("");
  const [table, setTable] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!pattern.trim()) {
      notifications.show({ message: "Pattern is required", color: "red" });
      return;
    }

    setSaving(true);
    try {
      await api.createPhiRule({
        pattern: pattern.trim(),
        maskingType: maskingType as MaskingType,
        alwaysMasked,
        database: database.trim() || undefined,
        table: table.trim() || undefined,
      });
      notifications.show({ message: "PHI rule created", color: "green" });
      onClose();
      onSuccess();
      setPattern("");
      setMaskingType("PARTIAL");
      setAlwaysMasked(false);
      setDatabase("");
      setTable("");
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title="Add PHI Tokenization Rule"
      size="md"
    >
      <TextInput
        label="Column Pattern"
        placeholder="e.g. *patient_name* or *ssn*"
        description="Use * as wildcard. Matches column names case-insensitively."
        value={pattern}
        onChange={(e) => setPattern(e.currentTarget.value)}
        mb="sm"
      />
      <Select
        label="Masking Type"
        data={[
          {
            value: "FULL",
            label: "FULL — Entire value replaced with ********",
          },
          { value: "PARTIAL", label: "PARTIAL — Last 4 chars visible" },
          { value: "HASH", label: "HASH — SHA256 token (tok_abc123...)" },
          { value: "REDACT", label: "REDACT — Replaced with [REDACTED]" },
        ]}
        value={maskingType}
        onChange={(v) => setMaskingType(v || "PARTIAL")}
        mb="sm"
      />
      <Switch
        label="Always masked (cannot be unmasked by anyone)"
        checked={alwaysMasked}
        onChange={(e) => setAlwaysMasked(e.currentTarget.checked)}
        mb="sm"
        color="red"
      />
      <Group grow mb="lg">
        <TextInput
          label="Database (optional)"
          placeholder="All databases"
          value={database}
          onChange={(e) => setDatabase(e.currentTarget.value)}
        />
        <TextInput
          label="Table (optional)"
          placeholder="All tables"
          value={table}
          onChange={(e) => setTable(e.currentTarget.value)}
        />
      </Group>
      <Group justify="flex-end">
        <Button variant="subtle" color="gray" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          loading={saving}
          disabled={!pattern.trim()}
        >
          Create Rule
        </Button>
      </Group>
    </Modal>
  );
}

// ═══════════════════════════════════════
// ── Audit Log Tab ──
// ═══════════════════════════════════════

const ACTION_COLORS: Record<string, string> = {
  QUERY_EXECUTE: "blue",
  QUERY_ERROR: "red",
  EXPORT_CSV: "teal",
  EXPORT_JSON: "teal",
  PHI_UNMASK: "orange",
  PHI_UNMASK_DENIED: "red",
  PHI_RULES_IMPORT: "teal",
  PHI_RULES_EXPORT: "teal",
  PHI_RULES_DELETE_ALL: "red",
  AUDIT_EXPORT: "teal",
  HISTORY_EXPORT: "teal",
  WRITE_SAVE: "gray",
  WRITE_SUBMIT: "grape",
  WRITE_RESUBMIT: "grape",
  WRITE_APPROVE: "green",
  WRITE_OVERRIDE: "red",
  WRITE_REJECT: "red",
  WRITE_EXECUTE: "green",
  WRITE_EXECUTE_ERROR: "red",
  WRITE_AI_REVIEW: "violet",
  WRITE_PREVIEW: "blue",
  WRITE_DELETE: "red",
  OBJECT_VIEW: "blue",
  JOB_VIEW: "blue",
  JOB_CHANGE_REFUSED: "red",
};

const ACTION_LABELS: Record<string, string> = {
  QUERY_EXECUTE: "Query",
  QUERY_ERROR: "Error",
  EXPORT_CSV: "CSV Export",
  EXPORT_JSON: "JSON Export",
  PHI_UNMASK: "PHI Unmasked",
  PHI_UNMASK_DENIED: "Unmask Denied",
  PHI_RULES_IMPORT: "PHI Rules Import",
  PHI_RULES_EXPORT: "PHI Rules Export",
  PHI_RULES_DELETE_ALL: "PHI Rules Purge",
  AUDIT_EXPORT: "Audit Export",
  HISTORY_EXPORT: "History Export",
  WRITE_SAVE: "Write Saved",
  WRITE_SUBMIT: "Write Submitted",
  WRITE_RESUBMIT: "Write Resubmitted",
  WRITE_APPROVE: "Write Approved",
  WRITE_OVERRIDE: "Write Overridden",
  WRITE_REJECT: "Write Rejected",
  WRITE_EXECUTE: "Write Executed",
  WRITE_EXECUTE_ERROR: "Write Failed",
  WRITE_AI_REVIEW: "Write AI Review",
  WRITE_PREVIEW: "Write Preview",
  WRITE_DELETE: "Write Deleted",
  OBJECT_VIEW: "Object Viewed",
  JOB_VIEW: "Job Viewed",
  JOB_CHANGE_REFUSED: "Job Change Refused",
};

interface AuditEntry {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  sql?: string;
  connectionId?: string;
  rowsReturned?: number;
  executionMs?: number;
  phiAccessed: boolean;
  phiFieldsUnmasked?: string[];
  phiUnmaskReason?: string;
  phiUnmaskNotes?: string;
  source?: "ui" | "mcp" | "api";
  timestamp: string;
}

const AUDIT_PAGE_SIZE = 100;
/** Mirrors the server's EXPORT_MAX_DAYS (server/services/audit-export.ts). */
const EXPORT_MAX_DAYS = 14;

function AuditLogTab() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [source, setSource] = useState<string>("live");
  const [archiving, setArchiving] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [q, setQ] = useState("");
  // The search that was actually run; paging and export use this, not the box.
  const [appliedQ, setAppliedQ] = useState("");

  const filterParams = (term = appliedQ) => ({
    action: filter !== "all" && filter !== "phi" ? filter : undefined,
    phi: filter === "phi",
    q: term || undefined,
  });

  const search = () => {
    setAppliedQ(q.trim());
    loadAudit(0, { q: q.trim() });
  };

  const loadAudit = async (
    p = 0,
    o: { q?: string; from?: string; to?: string } = {},
  ) => {
    setLoading(true);
    try {
      // One extra row tells us whether there is a next page.
      const params = {
        ...filterParams(o.q),
        limit: AUDIT_PAGE_SIZE + 1,
        offset: p * AUDIT_PAGE_SIZE,
        from: (o.from ?? fromDate) || undefined,
        to: (o.to ?? toDate) ? (o.to ?? toDate) + "T23:59:59" : undefined,
      };
      const data =
        source === "archive"
          ? await api.getArchiveLog(params)
          : await api.getAuditLog(params);
      setEntries(data.slice(0, AUDIT_PAGE_SIZE));
      setHasMore(data.length > AUDIT_PAGE_SIZE);
      setPage(p);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
  }, [source]);

  // Server-side, so it covers the whole range rather than the loaded page.
  // The server enforces the 14-day / 10,000-row limits and explains a refusal.
  const handleExport = async () => {
    setExporting(true);
    try {
      const csv = await api.exportAuditLog({
        ...filterParams(),
        from: fromDate,
        to: toDate,
        source,
      });
      downloadTextFile(`audit-log-${source}-${fromDate}-to-${toDate}.csv`, csv);
    } catch (err: any) {
      notifyError(err, "Settings", { title: "Export failed" });
    } finally {
      setExporting(false);
    }
  };

  const handleArchive = async () => {
    setArchiving(true);
    try {
      const result = await api.triggerArchive();
      notifications.show({ message: result.message, color: "green" });
      if (result.archived > 0) loadAudit(0);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setArchiving(false);
    }
  };

  return (
    <>
      {/* Filters row */}
      <Group justify="space-between" mb="sm" wrap="wrap">
        <Group gap="xs">
          <Select
            size="xs"
            value={filter}
            onChange={(v) => setFilter(v || "all")}
            data={[
              { value: "all", label: "All events" },
              { value: "phi", label: "PHI access only" },
              { value: "QUERY_EXECUTE", label: "Queries only" },
              { value: "QUERY_ERROR", label: "Errors only" },
              { value: "PHI_UNMASK", label: "PHI unmasked" },
              { value: "PHI_UNMASK_DENIED", label: "Denied unmask" },
            ]}
            style={{ width: 170 }}
          />
          <TextInput
            size="xs"
            placeholder="Search user, action, SQL…"
            aria-label="Search audit log"
            leftSection={<IconSearch size={14} />}
            value={q}
            onChange={(e) => setQ(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search();
            }}
            style={{ width: 220 }}
          />
          <TextInput
            size="xs"
            type="date"
            placeholder="From"
            value={fromDate}
            onChange={(e) => setFromDate(e.currentTarget.value)}
            style={{ width: 140 }}
          />
          <TextInput
            size="xs"
            type="date"
            placeholder="To"
            value={toDate}
            onChange={(e) => setToDate(e.currentTarget.value)}
            style={{ width: 140 }}
          />
          <Button size="xs" variant="light" onClick={search} loading={loading}>
            Search
          </Button>
          {(fromDate || toDate || q || appliedQ) && (
            <Button
              size="xs"
              variant="subtle"
              color="gray"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setQ("");
                setAppliedQ("");
                loadAudit(0, { q: "", from: "", to: "" });
              }}
            >
              Clear
            </Button>
          )}
        </Group>
        <Group gap="xs">
          <Select
            size="xs"
            value={source}
            onChange={(v) => setSource(v || "live")}
            data={[
              { value: "live", label: "Live log" },
              { value: "archive", label: "Archive (30d+)" },
            ]}
            style={{ width: 150 }}
          />
          <Tooltip label="Move entries older than 30 days to archive">
            <Button
              size="xs"
              variant="subtle"
              onClick={handleArchive}
              loading={archiving}
            >
              Archive Now
            </Button>
          </Tooltip>
          <Tooltip
            label={
              fromDate && toDate
                ? `Download every matching entry from ${fromDate} to ${toDate} (UTC)`
                : `Pick a From and To date first (up to ${EXPORT_MAX_DAYS} days)`
            }
          >
            {/* A disabled button gets no hover; the span carries the tooltip. */}
            <span>
              <Button
                size="xs"
                variant="subtle"
                leftSection={<IconDownload size={14} />}
                onClick={handleExport}
                loading={exporting}
                disabled={!fromDate || !toDate}
              >
                Export CSV
              </Button>
            </span>
          </Tooltip>
          <Button
            size="xs"
            variant="subtle"
            leftSection={<IconRefresh size={14} />}
            onClick={() => loadAudit(page)}
            loading={loading}
          >
            Refresh
          </Button>
        </Group>
      </Group>

      <Text size="xs" c="dimmed" mb="sm">
        {entries.length === 0
          ? "No events"
          : `Events ${page * AUDIT_PAGE_SIZE + 1}–${page * AUDIT_PAGE_SIZE + entries.length}`}
        {source === "archive" && " (from archive)"}
      </Text>

      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
        }}
      >
        <div>
          <Table
            highlightOnHover
            verticalSpacing="xs"
            horizontalSpacing="lg"
            layout="fixed"
          >
            <Table.Thead style={{ background: "var(--surface2)" }}>
              <Table.Tr>
                <Table.Th style={{ width: 190 }}>Timestamp</Table.Th>
                <Table.Th style={{ width: 320 }}>User</Table.Th>
                <Table.Th style={{ width: 150 }}>Action</Table.Th>
                <Table.Th style={{ width: 100 }}>PHI</Table.Th>
                <Table.Th style={{ width: 90, textAlign: "right" }}>
                  Rows
                </Table.Th>
                <Table.Th style={{ width: 90, textAlign: "right" }}>
                  Time
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {entries.map((entry) => (
                <Table.Tr
                  key={entry.id}
                  onClick={() =>
                    setExpandedId(expandedId === entry.id ? null : entry.id)
                  }
                  style={{ cursor: "pointer" }}
                >
                  <Table.Td>
                    <Text size="xs" ff="monospace" c="dimmed">
                      {new Date(entry.timestamp + "Z").toLocaleString()}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Avatar
                        size={24}
                        radius="xl"
                        color="primary"
                        variant="light"
                      >
                        {getInitials(entry.userEmail)}
                      </Avatar>
                      <Text size="xs" fw={600} truncate>
                        {entry.userEmail}
                      </Text>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Badge
                      size="sm"
                      radius="sm"
                      color={ACTION_COLORS[entry.action] || "gray"}
                      variant="light"
                      style={{ overflow: "visible" }}
                    >
                      {ACTION_LABELS[entry.action] || entry.action}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    {entry.phiAccessed ? (
                      <Badge
                        size="sm"
                        radius="sm"
                        color="red"
                        variant="light"
                        style={{ overflow: "visible" }}
                      >
                        EXPOSED
                      </Badge>
                    ) : entry.action === "PHI_UNMASK_DENIED" ? (
                      <Badge
                        size="sm"
                        radius="sm"
                        color="orange"
                        variant="light"
                        style={{ overflow: "visible" }}
                      >
                        DENIED
                      </Badge>
                    ) : (
                      <Text size="xs" c="dimmed">
                        —
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>
                    <Text size="xs" ff="monospace">
                      {entry.rowsReturned ?? "—"}
                    </Text>
                  </Table.Td>
                  <Table.Td style={{ textAlign: "right" }}>
                    <Text size="xs" ff="monospace" c="dimmed">
                      {entry.executionMs != null
                        ? `${entry.executionMs}ms`
                        : "—"}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
              {entries.length === 0 && !loading && (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text ta="center" c="dimmed" py="lg">
                      No audit entries found
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </div>
      </div>

      {(page > 0 || hasMore) && (
        <Group justify="flex-end" gap="xs" mt="sm">
          <Button
            size="xs"
            variant="subtle"
            disabled={page === 0 || loading}
            onClick={() => loadAudit(page - 1)}
          >
            Previous
          </Button>
          <Text size="xs" c="dimmed">
            Page {page + 1}
          </Text>
          <Button
            size="xs"
            variant="subtle"
            disabled={!hasMore || loading}
            onClick={() => loadAudit(page + 1)}
          >
            Next
          </Button>
        </Group>
      )}

      {/* Expanded detail modal */}
      <AuditDetailModal
        entry={entries.find((e) => e.id === expandedId) || null}
        onClose={() => setExpandedId(null)}
      />
    </>
  );
}

function AuditDetailModal({
  entry,
  onClose,
}: {
  entry: AuditEntry | null;
  onClose: () => void;
}) {
  if (!entry) return null;

  return (
    <Modal
      opened={!!entry}
      onClose={onClose}
      title="Audit Entry Detail"
      size="lg"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Group gap="lg">
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              Timestamp
            </Text>
            <Text size="sm" ff="monospace">
              {new Date(entry.timestamp + "Z").toLocaleString()}
            </Text>
          </div>
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              User
            </Text>
            <Text size="sm">{entry.userEmail}</Text>
          </div>
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              Action
            </Text>
            <Badge
              color={ACTION_COLORS[entry.action] || "gray"}
              variant="light"
            >
              {ACTION_LABELS[entry.action] || entry.action}
            </Badge>
          </div>
          {entry.source && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Via
              </Text>
              <Badge
                color={entry.source === "mcp" ? "grape" : "gray"}
                variant="light"
              >
                {entry.source === "mcp"
                  ? "MCP agent"
                  : entry.source === "api"
                    ? "API client"
                    : "D-Pilot UI"}
              </Badge>
            </div>
          )}
        </Group>

        {entry.connectionId && (
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              Connection
            </Text>
            <Text size="sm" ff="monospace">
              {entry.connectionId}
            </Text>
          </div>
        )}

        {entry.sql && (
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              SQL
            </Text>
            <div
              style={{
                background: "var(--surface2)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius-md)",
                padding: "10px 14px",
                fontFamily: "var(--font-mono)",
                fontSize: 12,
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
                maxHeight: 200,
                overflow: "auto",
              }}
            >
              {entry.sql}
            </div>
          </div>
        )}

        <Group gap="lg">
          {entry.rowsReturned != null && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Rows Returned
              </Text>
              <Text size="sm" ff="monospace">
                {entry.rowsReturned}
              </Text>
            </div>
          )}
          {entry.executionMs != null && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Execution Time
              </Text>
              <Text size="sm" ff="monospace">
                {entry.executionMs}ms
              </Text>
            </div>
          )}
        </Group>

        {/* PHI Section */}
        {(entry.phiAccessed || entry.action === "PHI_UNMASK_DENIED") && (
          <div
            style={{
              background: entry.phiAccessed
                ? "color-mix(in srgb, var(--error) 6%, transparent)"
                : "color-mix(in srgb, var(--warning) 6%, transparent)",
              border: `1px solid ${entry.phiAccessed ? "color-mix(in srgb, var(--error) 20%, transparent)" : "color-mix(in srgb, var(--warning) 20%, transparent)"}`,
              borderRadius: "var(--radius-md)",
              padding: 14,
            }}
          >
            <Group gap={6} mb={8}>
              <IconAlertTriangle
                size={14}
                color={entry.phiAccessed ? "var(--error)" : "var(--warning)"}
              />
              <Text
                size="xs"
                fw={700}
                c={entry.phiAccessed ? "red" : "orange"}
                tt="uppercase"
              >
                {entry.phiAccessed ? "PHI Data Exposed" : "PHI Unmask Denied"}
              </Text>
            </Group>

            {entry.phiFieldsUnmasked && entry.phiFieldsUnmasked.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <Text size="xs" c="dimmed" fw={700} mb={2}>
                  Fields Unmasked
                </Text>
                <Group gap={4}>
                  {entry.phiFieldsUnmasked.map((f) => (
                    <Badge
                      key={f}
                      size="xs"
                      variant="light"
                      color="red"
                      ff="monospace"
                    >
                      {f}
                    </Badge>
                  ))}
                </Group>
              </div>
            )}

            {entry.phiUnmaskReason && (
              <div style={{ marginBottom: 4 }}>
                <Text size="xs" c="dimmed" fw={700} mb={2}>
                  Reason
                </Text>
                <Text size="sm">{entry.phiUnmaskReason}</Text>
              </div>
            )}

            {entry.phiUnmaskNotes && (
              <div>
                <Text size="xs" c="dimmed" fw={700} mb={2}>
                  Notes
                </Text>
                <Text size="sm" c="dimmed">
                  {entry.phiUnmaskNotes}
                </Text>
              </div>
            )}
          </div>
        )}
      </div>

      <Group justify="flex-end" mt="lg">
        <Button variant="subtle" color="gray" onClick={onClose}>
          Close
        </Button>
      </Group>
    </Modal>
  );
}

// ═══════════════════════════════════════
// ── Azure OpenAI Tab ──
// ═══════════════════════════════════════

interface AzureTestResult {
  success: boolean;
  message: string;
  endpoint?: string;
  deployment?: string;
  model?: string;
}

function AzureOpenAiTab() {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<AzureTestResult | null>(null);
  const [columnValues, setColumnValues] = useState<boolean | null>(null);
  const [savingValues, setSavingValues] = useState(false);

  useEffect(() => {
    api
      .getAiSettings()
      .then((s) => setColumnValues(s.columnValues))
      .catch((err) => notifyError(err, "Settings"));
  }, []);

  const saveColumnValues = async (next: boolean) => {
    setSavingValues(true);
    try {
      const s = await api.updateAiSettings({ columnValues: next });
      setColumnValues(s.columnValues);
      notifications.show({ message: "AI settings updated", color: "green" });
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setSavingValues(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      const data = await api.testAzureConnection();
      setResult(data);
    } catch (err: any) {
      setResult({ success: false, message: err.message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      {/* Info banner */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 12,
          background: "color-mix(in srgb, var(--accent) 6%, transparent)",
          border:
            "1px solid color-mix(in srgb, var(--accent) 20%, transparent)",
          borderRadius: "var(--radius-lg)",
          padding: 16,
          marginBottom: 20,
        }}
      >
        <div style={{ fontSize: 24, flexShrink: 0 }}>✨</div>
        <div>
          <Text fw={700} size="sm" c="var(--accent-text)" mb={4}>
            Azure OpenAI Connection
          </Text>
          <Text size="xs" c="dimmed" style={{ lineHeight: 1.6 }}>
            Configure the provider below; a value saved here overrides the
            matching{" "}
            <Text span ff="monospace" size="xs">
              AZURE_OPENAI_*
            </Text>{" "}
            environment variable. Save, then send a test request to verify the
            keys are valid.
          </Text>
        </div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <RuntimeSettingsForm groups={["ai"]} />
      </div>

      <Group mb="lg">
        <Button
          leftSection={<IconSparkles size={16} />}
          onClick={handleTest}
          loading={testing}
        >
          Test Connect to Azure OpenAI
        </Button>
      </Group>

      <Group
        justify="space-between"
        wrap="nowrap"
        mb="lg"
        style={{ maxWidth: 520 }}
      >
        <div>
          <Text fw={700} size="sm" c="var(--text)">
            Include column values in AI context
          </Text>
          <Text size="xs" c="dimmed">
            Sends the distinct values of short text columns with at most 20
            values that no PHI rule matches (e.g. a status column), so queries
            use the stored spelling. Postgres reads them from planner
            statistics; SQL Server samples them.
          </Text>
        </div>
        <Switch
          checked={!!columnValues}
          onChange={(e) => saveColumnValues(e.currentTarget.checked)}
          disabled={columnValues === null || savingValues}
          size="md"
          color="teal"
          aria-label="Include column values in AI context"
        />
      </Group>

      {/* Result panel */}
      {result && (
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 12,
            background: result.success
              ? "color-mix(in srgb, var(--success) 6%, transparent)"
              : "color-mix(in srgb, var(--error) 6%, transparent)",
            border: `1px solid ${result.success ? "color-mix(in srgb, var(--success) 25%, transparent)" : "color-mix(in srgb, var(--error) 25%, transparent)"}`,
            borderRadius: "var(--radius-lg)",
            padding: 16,
          }}
        >
          <div style={{ flexShrink: 0, marginTop: 2 }}>
            {result.success ? (
              <IconCheck size={20} color="var(--success)" />
            ) : (
              <IconX size={20} color="var(--error)" />
            )}
          </div>
          <div style={{ flex: 1 }}>
            <Group gap={8} mb={6}>
              <Badge color={result.success ? "green" : "red"} variant="light">
                {result.success ? "SUCCESS" : "FAILED"}
              </Badge>
            </Group>
            <Text size="sm" mb={result.endpoint ? "sm" : 0}>
              {result.message}
            </Text>
            {result.endpoint && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <Text size="xs" c="dimmed" ff="monospace">
                  endpoint: {result.endpoint}
                </Text>
                {result.deployment && (
                  <Text size="xs" c="dimmed" ff="monospace">
                    deployment: {result.deployment}
                  </Text>
                )}
                {result.model && (
                  <Text size="xs" c="dimmed" ff="monospace">
                    model: {result.model}
                  </Text>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════
// ── Runtime settings (/api/settings) ──
// ═══════════════════════════════════════

type SettingGroup = AppSettingView["group"];

const SETTING_GROUP_LABELS: Record<SettingGroup, string> = {
  ai: "Azure OpenAI",
  branding: "Branding",
  limits: "Limits",
};

/** Labels and input kinds for the keys server/config/settings.ts defines. */
const SETTING_META: Record<
  string,
  { label: string; hint?: string; kind?: "bool" | "int" | "number" }
> = {
  AZURE_OPENAI_ENDPOINT: {
    label: "Endpoint",
    hint: "https://<resource>.openai.azure.com",
  },
  AZURE_OPENAI_KEY: { label: "API key" },
  AZURE_OPENAI_DEPLOYMENT: { label: "Deployment" },
  AZURE_OPENAI_MODEL: { label: "Model" },
  AZURE_OPENAI_API_VERSION: { label: "API version" },
  AZURE_OPENAI_INSECURE_TLS: {
    label: "Skip TLS verification",
    hint: "Only for a proxy with a self-signed certificate",
    kind: "bool",
  },
  APP_NAME: { label: "App name" },
  LOGO_URL: { label: "Logo URL", hint: "Top-bar logo on the light theme" },
  LIGHT_LOGO_URL: {
    label: "Light logo URL",
    hint: "Light-coloured logo for the dark theme",
  },
  FAVICON_URL: { label: "Favicon URL" },
  EMAIL_DOMAIN: { label: "Email domain" },
  LOGIN_TAGLINE: {
    label: "Login tagline",
    hint: "Under the app name on the login page; empty hides it",
  },
  LOGIN_SUBTITLE: {
    label: "Login subtitle",
    hint: "e.g. a compliance note; empty hides it",
  },
  NETWORK_HINT: {
    label: "Network hint",
    hint: "Shown when a database or the D-Pilot server can't be reached, e.g. 'Connect to the VPN and retry.'",
  },
  APP_BASE_URL: {
    label: "Public base URL",
    hint: "Used in links the server builds",
  },
  MAX_ROWS: { label: "Max rows per query", kind: "int" },
  QUERY_TIMEOUT_MS: { label: "Query timeout (ms)", kind: "int" },
  MCP_MAX_ROWS: { label: "Max rows per MCP query", kind: "int" },
  SCHEMA_CACHE_TTL_HOURS: {
    label: "Schema cache TTL (hours)",
    kind: "number",
  },
  JWT_EXPIRES_IN: { label: "Session length", hint: 'e.g. "24h" or "7d"' },
};

const SOURCE_BADGE: Record<
  AppSettingView["source"],
  { label: string; color: string; variant: string; tip: string }
> = {
  db: {
    label: "DB",
    color: "blue",
    variant: "light",
    tip: "Saved in Settings — overrides .env",
  },
  env: {
    label: ".env",
    color: "neutral",
    variant: "light",
    tip: "From the server environment",
  },
  default: {
    label: "default",
    color: "neutral",
    variant: "outline",
    tip: "Built-in default",
  },
};

const SECRET_PLACEHOLDER = "•••• (unchanged)";

/**
 * Secret → the settings that decide where it is sent. The server refuses to
 * keep a stored secret when any of them changes, so it has to be typed again;
 * resetting the secret resets them too.
 */
const SECRET_TARGET: Record<string, { keys: string[]; label: string }> = {
  AZURE_OPENAI_KEY: {
    keys: ["AZURE_OPENAI_ENDPOINT", "AZURE_OPENAI_INSECURE_TLS"],
    label: "the endpoint or TLS setting",
  },
};

/** Secrets never come back from the server, so their draft starts blank. */
const initialValue = (s: AppSettingView) => (s.secret ? "" : (s.value ?? ""));

/**
 * One input per setting in `groups`, saved together. The server validates and
 * answers 400 with "<KEY> <problem>", which is shown under that field.
 * Branding comes from /api/config, so it is reloaded after every save/reset
 * to apply it without a page reload.
 */
function RuntimeSettingsForm({ groups }: { groups: SettingGroup[] }) {
  const [settings, setSettings] = useState<AppSettingView[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [fieldError, setFieldError] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);

  const apply = (list: AppSettingView[]) => {
    setSettings(list);
    setDraft(Object.fromEntries(list.map((s) => [s.key, initialValue(s)])));
    setFieldError({});
    setFormError(null);
  };

  const load = () => {
    api
      .getAppSettings()
      .then(apply)
      .catch((err) => setLoadError(err.message));
  };
  useEffect(load, []);

  const visible = (settings ?? []).filter((s) => groups.includes(s.group));
  // Bools compare by meaning, so re-ticking an env "1" is not an edit.
  const edited = (s: AppSettingView) =>
    SETTING_META[s.key]?.kind === "bool"
      ? settingBool(draft[s.key]) !== settingBool(initialValue(s))
      : draft[s.key] !== initialValue(s);
  const dirty = visible.filter(edited);

  const showError = (err: any) => {
    const msg: string = err?.message ?? String(err);
    const key = visible.find((s) => msg.startsWith(`${s.key} `))?.key;
    if (key) setFieldError({ [key]: msg });
    else setFormError(msg);
  };

  const save = async () => {
    setSaving(true);
    setFieldError({});
    setFormError(null);
    try {
      apply(
        await api.updateAppSettings(
          Object.fromEntries(dirty.map((s) => [s.key, draft[s.key]])),
        ),
      );
      await loadAppConfig().catch(() => {});
      notifications.show({ message: "Settings saved", color: "green" });
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const reset = async (key: string) => {
    setResetting(key);
    try {
      apply(await api.resetAppSetting(key));
      await loadAppConfig().catch(() => {});
      notifications.show({ message: `${key} reset`, color: "green" });
    } catch (err) {
      notifyError(err, "Settings");
    } finally {
      setResetting(null);
    }
  };

  if (loadError) {
    return (
      <Alert color="red" title="Could not load settings">
        <Text size="sm" mb="xs">
          {loadError}
        </Text>
        <Button
          size="xs"
          variant="light"
          color="red"
          onClick={() => {
            setLoadError(null);
            load();
          }}
        >
          Retry
        </Button>
      </Alert>
    );
  }
  if (!settings) {
    return (
      <Stack gap="xs">
        {groups.map((g) => (
          <Skeleton key={g} height={160} />
        ))}
      </Stack>
    );
  }

  const set = (key: string, value: string) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setFieldError((e) => (e[key] ? {} : e));
  };

  const control = (s: AppSettingView) => {
    const meta = SETTING_META[s.key];
    const label = meta?.label ?? s.key;
    const common = {
      "aria-label": label,
      error: fieldError[s.key],
      size: "xs" as const,
    };
    if (s.secret) {
      const target = SECRET_TARGET[s.key];
      // Required only while the target is edited and nothing new is typed.
      const reenter =
        !!target &&
        !!s.set &&
        !draft[s.key] &&
        visible.some((v) => target.keys.includes(v.key) && edited(v));
      return (
        <PasswordInput
          {...common}
          required={reenter}
          description={
            reenter
              ? `Re-enter the key when changing ${target.label}`
              : undefined
          }
          value={draft[s.key]}
          onChange={(e) => set(s.key, e.currentTarget.value)}
          placeholder={s.set ? SECRET_PLACEHOLDER : "Not set"}
          autoComplete="new-password"
        />
      );
    }
    switch (meta?.kind) {
      case "bool":
        return (
          <Checkbox
            {...common}
            checked={settingBool(draft[s.key])}
            onChange={(e) =>
              set(s.key, e.currentTarget.checked ? "true" : "false")
            }
          />
        );
      default:
        return (
          <TextInput
            {...common}
            type={
              meta?.kind === "int" || meta?.kind === "number"
                ? "number"
                : "text"
            }
            min={
              meta?.kind === "int" ? 1 : meta?.kind === "number" ? 0 : undefined
            }
            max={s.max}
            description={
              s.max !== undefined ? `max ${s.max.toLocaleString()}` : undefined
            }
            value={draft[s.key]}
            onChange={(e) => set(s.key, e.currentTarget.value)}
            placeholder={s.source === "default" ? "Not set" : undefined}
          />
        );
    }
  };

  return (
    <Stack gap="md">
      {groups.map((g) => (
        <Panel key={g}>
          <div className="dp-eyebrow" style={{ marginBottom: 12 }}>
            {SETTING_GROUP_LABELS[g]}
          </div>
          <Stack gap="sm">
            {visible
              .filter((s) => s.group === g)
              .map((s) => {
                const meta = SETTING_META[s.key];
                const badge = SOURCE_BADGE[s.source];
                return (
                  <div
                    key={s.key}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "minmax(180px, 240px) 1fr auto",
                      gap: 12,
                      alignItems: "start",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" fw={600} c="var(--text)">
                        {meta?.label ?? s.key}
                      </Text>
                      <Text size="xs" ff="monospace" c="dimmed" truncate>
                        {s.key}
                      </Text>
                      {meta?.hint && (
                        <Text size="xs" c="dimmed">
                          {meta.hint}
                        </Text>
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>{control(s)}</div>
                    <Group
                      gap={6}
                      wrap="nowrap"
                      style={{ minWidth: 112, paddingTop: 7 }}
                    >
                      <Tooltip label={badge.tip}>
                        <Badge
                          size="xs"
                          color={badge.color}
                          variant={badge.variant}
                        >
                          {badge.label}
                        </Badge>
                      </Tooltip>
                      {s.source === "db" && (
                        <Tooltip
                          label={
                            s.group === "ai"
                              ? "Remove the saved value"
                              : "Remove the saved value and fall back to .env / default"
                          }
                        >
                          <Button
                            size="compact-xs"
                            variant="subtle"
                            color="neutral"
                            loading={resetting === s.key}
                            onClick={() => reset(s.key)}
                            aria-label={`Reset ${s.key}`}
                          >
                            Reset
                          </Button>
                        </Tooltip>
                      )}
                    </Group>
                  </div>
                );
              })}
          </Stack>
        </Panel>
      ))}
      {formError && (
        <Alert color="red" icon={<IconAlertTriangle size={16} />}>
          {formError}
        </Alert>
      )}
      <Group justify="flex-end" gap="xs">
        <Button
          variant="subtle"
          color="neutral"
          disabled={dirty.length === 0 || saving}
          onClick={() => apply(settings)}
        >
          Discard
        </Button>
        <Button
          onClick={save}
          loading={saving}
          disabled={dirty.length === 0}
          leftSection={<IconCheck size={16} />}
        >
          Save{dirty.length > 0 ? ` (${dirty.length})` : ""}
        </Button>
      </Group>
    </Stack>
  );
}

// ═══════════════════════════════════════
// ── Connections Tab ──
// ═══════════════════════════════════════

// Helper text under the field, so inputs side by side in a grid line up.
const BELOW: ("label" | "input" | "description" | "error")[] = [
  "label",
  "input",
  "description",
  "error",
];

const DB_TYPES = ["postgres", "mssql", "mongodb", "elasticsearch"];

/** After any change: the admin list, plus what the rest of the app reads. */
async function refreshAppConnections(): Promise<void> {
  await Promise.all([loadConnections(), loadAppConfig()]).catch(() => {});
}

function ConnectionsTab() {
  const [conns, setConns] = useState<ConnectionAdminView[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ConnectionAdminView | "new" | null>(
    null,
  );
  const [deleting, setDeleting] = useState<ConnectionAdminView | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [tests, setTests] = useState<Record<string, boolean | "pending">>({});
  const {
    query: connQuery,
    setQuery: setConnQuery,
    page: connPage,
    setPage: setConnPage,
    pageItems: pageConns,
    total: connMatches,
    totalPages: connPages,
  } = useListFilter(conns ?? [], (c) =>
    [c.name, c.id, c.env, c.type, c.host, c.database].join(" "),
  );

  const load = () => {
    api
      .getAdminConnections()
      .then(setConns)
      .catch((err) => setLoadError(err.message));
  };
  useEffect(load, []);

  const changed = () => {
    load();
    refreshAppConnections();
  };

  const test = async (id: string) => {
    setTests((t) => ({ ...t, [id]: "pending" }));
    try {
      const { connected } = await api.testConnection(id);
      setTests((t) => ({ ...t, [id]: connected }));
    } catch (err) {
      setTests((t) => ({ ...t, [id]: false }));
      notifyError(err, "Settings");
    }
  };

  return (
    <>
      <Group justify="space-between" mb="md">
        <Text size="sm" c="dimmed">
          Saved here, a connection applies immediately. Its environment name
          also defines the environment — a new name adds one.
        </Text>
        <Group gap="xs" wrap="nowrap">
          <Button
            variant="default"
            leftSection={<IconUpload size={16} />}
            onClick={() => setImportOpen(true)}
          >
            Import
          </Button>
          <Button
            leftSection={<IconPlus size={16} />}
            onClick={() => setEditing("new")}
          >
            Add connection
          </Button>
        </Group>
      </Group>

      {loadError ? (
        <Alert color="red" title="Could not load connections">
          <Text size="sm" mb="xs">
            {loadError}
          </Text>
          <Button
            size="xs"
            variant="light"
            color="red"
            onClick={() => {
              setLoadError(null);
              load();
            }}
          >
            Retry
          </Button>
        </Alert>
      ) : !conns ? (
        <Skeleton height={200} />
      ) : conns.length === 0 ? (
        <Panel>
          <Text size="sm" c="dimmed" ta="center" py="lg">
            No connections yet. Add one to start querying.
          </Text>
        </Panel>
      ) : (
        <Panel>
          <TextInput
            size="xs"
            mb="sm"
            placeholder="Search connections…"
            aria-label="Search connections"
            leftSection={<IconSearch size={14} />}
            value={connQuery}
            onChange={(e) => setConnQuery(e.currentTarget.value)}
            style={{ maxWidth: 320 }}
          />
          <Table verticalSpacing="xs" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Name</Table.Th>
                <Table.Th>Env</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Target</Table.Th>
                <Table.Th>Credentials</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {connMatches === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text size="sm" c="dimmed" ta="center" py="lg">
                      No matches
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
              {pageConns.map((c) => {
                const t = tests[c.id];
                return (
                  <Table.Tr key={c.id}>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {c.name}
                      </Text>
                      <Text size="xs" ff="monospace" c="dimmed">
                        {c.id}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge size="xs" variant="light" color={envColor(c.env)}>
                        {c.env}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs">{c.type}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" ff="monospace" truncate maw={260}>
                        {c.host
                          ? `${c.host}${c.port ? `:${c.port}` : ""}`
                          : c.uriSet
                            ? "URI"
                            : "—"}
                        {c.database ? ` / ${c.database}` : ""}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="xs" c="dimmed">
                        {[c.passwordSet && "password", c.uriSet && "URI"]
                          .filter(Boolean)
                          .join(", ") || "none"}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4} justify="flex-end" wrap="nowrap">
                        {t === true && (
                          <Badge size="xs" color="green" variant="light">
                            Connected
                          </Badge>
                        )}
                        {t === false && (
                          <Badge size="xs" color="red" variant="light">
                            Failed
                          </Badge>
                        )}
                        <Tooltip label="Test connection">
                          <ActionIcon
                            variant="subtle"
                            color="neutral"
                            aria-label={`Test ${c.name}`}
                            loading={t === "pending"}
                            onClick={() => test(c.id)}
                          >
                            <IconPlugConnected size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Edit">
                          <ActionIcon
                            variant="subtle"
                            color="neutral"
                            aria-label={`Edit ${c.name}`}
                            onClick={() => setEditing(c)}
                          >
                            <IconEdit size={16} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Delete">
                          <ActionIcon
                            variant="subtle"
                            color="red"
                            aria-label={`Delete ${c.name}`}
                            onClick={() => setDeleting(c)}
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
          {connPages > 1 && (
            <Pagination
              size="xs"
              mt="sm"
              total={connPages}
              value={connPage}
              onChange={setConnPage}
            />
          )}
        </Panel>
      )}

      {editing && (
        <ConnectionModal
          connection={editing === "new" ? null : editing}
          copyFrom={conns ?? []}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            changed();
          }}
        />
      )}
      {importOpen && (
        <ImportConnectionsModal
          onClose={() => setImportOpen(false)}
          onImported={() => {
            setImportOpen(false);
            changed();
          }}
        />
      )}
      <DeleteConnectionModal
        connection={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={changed}
      />
    </>
  );
}

const IMPORT_PLACEHOLDER = `[
  {
    "id": "qa-orders",
    "name": "QA Orders",
    "env": "QA",
    "type": "postgres",
    "host": "db.example.com",
    "port": 5432,
    "database": "orders",
    "username": "dpilot",
    "password": "…"
  }
]`;

/** The server's verdict on one pasted text (`for`). */
type ImportCheck = { for: string } & (
  | { state: "done"; errors: Map<number, string> }
  | { state: "failed"; error: string }
);

/** A pasted row's connection test — results belong to the text they ran on. */
type RowTest =
  | { state: "running" }
  | { state: "ok" }
  | { state: "failed"; error: string };
const NO_TESTS = new Map<number, RowTest>();

/** One preview cell: a string/number field of a pasted item, else blank. */
function importField(item: unknown, key: string): string {
  const v = (item as Record<string, unknown> | null)?.[key];
  return typeof v === "string" || typeof v === "number" ? String(v) : "";
}

function ImportConnectionsModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: () => void;
}) {
  const [text, setText] = useState("");
  const [debounced] = useDebouncedValue(text, 300);
  const [result, setResult] = useState<ImportCheck | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  // Keyed by the text they ran on, so any edit clears them, and a result that
  // lands after an edit is dropped rather than shown against changed values.
  const [tests, setTests] = useState({ for: "", rows: NO_TESTS });
  const textRef = useRef(text);

  // Parsing is cheap, so the preview follows every keystroke; only the
  // server check (and showing a syntax error mid-typing) waits for a pause.
  const parsed = text.trim() ? parseConnectionsJson(text) : null;
  const items = parsed && "items" in parsed ? parsed.items : null;

  // The server validates each item (dry run), so the field rules are the
  // create route's own — nothing duplicated here.
  useEffect(() => {
    const settled = debounced.trim() ? parseConnectionsJson(debounced) : null;
    if (!settled || !("items" in settled)) return;
    let stale = false;
    api
      .checkConnectionImport(settled.items)
      .then(({ errors }) => {
        if (!stale)
          setResult({
            for: debounced,
            state: "done",
            errors: new Map(errors.map((e) => [e.index, e.error])),
          });
      })
      .catch((err) => {
        if (!stale)
          setResult({ for: debounced, state: "failed", error: err.message });
      });
    return () => {
      stale = true;
    };
  }, [debounced]);

  const check = result?.for === debounced ? result : null;
  const pending = text !== debounced || (!!items && !check);
  const errorCount = check?.state === "done" ? check.errors.size : 0;
  const ready =
    !!items && !pending && check?.state === "done" && errorCount === 0;

  const rowTests = tests.for === text ? tests.rows : NO_TESTS;
  const testable = (i: number) =>
    !pending && check?.state === "done" && !check.errors.has(i);
  const setRowTest = (forText: string, i: number, t: RowTest) =>
    setTests((prev) => {
      if (forText !== textRef.current) return prev;
      const rows = new Map(prev.for === forText ? prev.rows : NO_TESTS);
      rows.set(i, t);
      return { for: forText, rows };
    });
  // No `id`: these are unsaved, so the server uses only the pasted values and
  // returns the driver's full error.
  // Only reachable from a row's button or "Test all", both shown only with items.
  const testRow = async (forText: string, i: number) => {
    setRowTest(forText, i, { state: "running" });
    const { id: _id, ...body } = items![i] as Record<string, unknown>;
    try {
      const r = await api.testConnectionDraft(
        body as Parameters<typeof api.testConnectionDraft>[0],
      );
      setRowTest(
        forText,
        i,
        r.ok
          ? { state: "ok" }
          : { state: "failed", error: r.error ?? "Failed" },
      );
    } catch (err) {
      setRowTest(forText, i, {
        state: "failed",
        error: (err as Error).message,
      });
    }
  };
  const testAll = () => {
    const rows = items!.map((_, i) => i).filter(testable);
    void runLimited(rows, 4, (i) => testRow(text, i));
  };
  const testing = [...rowTests.values()].some((t) => t.state === "running");
  const failedTests = [...rowTests.values()].filter(
    (t) => t.state === "failed",
  ).length;

  const submit = async () => {
    if (!items || !ready) return;
    setImporting(true);
    setImportError(null);
    try {
      const created = await api.importConnections(items);
      notifications.show({
        message: `Imported ${created.length} connection${created.length === 1 ? "" : "s"}`,
        color: "green",
      });
      onImported();
    } catch (err) {
      setImportError((err as Error).message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal opened onClose={onClose} title="Import connections" size="xl">
      <Stack gap="sm">
        <Text size="sm" c="dimmed">
          Paste an array of connections, or a single connection object — an old{" "}
          <Code>DBFORGE_CONNECTIONS</Code> value works as-is. Nothing is saved
          unless every row is valid, and existing connections are never
          overwritten.
        </Text>
        <Textarea
          aria-label="Connections JSON"
          placeholder={IMPORT_PLACEHOLDER}
          autosize
          minRows={16}
          maxRows={24}
          spellCheck={false}
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.currentTarget.value);
            textRef.current = e.currentTarget.value;
            setImportError(null);
          }}
          error={
            text === debounced && parsed && "error" in parsed
              ? parsed.error
              : undefined
          }
          styles={{
            input: {
              fontFamily: "var(--font-mono)",
              fontSize: "var(--text-xs)",
            },
          }}
        />
        {check?.state === "failed" && (
          <Alert color="red" icon={<IconAlertTriangle size={16} />}>
            {check.error}
          </Alert>
        )}
        {items && check?.state !== "failed" && (
          <Panel>
            <ScrollArea.Autosize mah={280}>
              <Table verticalSpacing={4} fz="xs">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>ID</Table.Th>
                    <Table.Th>Name</Table.Th>
                    <Table.Th>Env</Table.Th>
                    <Table.Th>Type</Table.Th>
                    <Table.Th>Target</Table.Th>
                    <Table.Th>Status</Table.Th>
                    <Table.Th>Test</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {items.map((item, i) => {
                    const env = importField(item, "env");
                    const host = importField(item, "host");
                    const port = importField(item, "port");
                    const database = importField(item, "database");
                    const error =
                      check?.state === "done" ? check.errors.get(i) : undefined;
                    const target = `${
                      host
                        ? `${host}${port ? `:${port}` : ""}`
                        : importField(item, "uri")
                          ? "URI"
                          : "—"
                    }${database ? ` / ${database}` : ""}`;
                    const t = rowTests.get(i);
                    return (
                      <Table.Tr key={i}>
                        <Table.Td
                          ff="monospace"
                          style={{ whiteSpace: "nowrap" }}
                        >
                          {importField(item, "id") || "—"}
                        </Table.Td>
                        <Table.Td>{importField(item, "name")}</Table.Td>
                        <Table.Td>
                          {env && (
                            <Badge
                              size="xs"
                              variant="light"
                              color={envColor(env)}
                            >
                              {env}
                            </Badge>
                          )}
                        </Table.Td>
                        <Table.Td>{importField(item, "type")}</Table.Td>
                        <Table.Td ff="monospace">
                          <Text
                            size="xs"
                            ff="monospace"
                            truncate
                            maw={220}
                            title={target}
                          >
                            {target}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          {pending ? (
                            <Text size="xs" c="dimmed">
                              Checking…
                            </Text>
                          ) : error ? (
                            <Text size="xs" c="var(--error)">
                              {error}
                            </Text>
                          ) : (
                            <Badge size="xs" color="green" variant="light">
                              Ready
                            </Badge>
                          )}
                        </Table.Td>
                        <Table.Td style={{ whiteSpace: "nowrap" }}>
                          <Group gap={6} wrap="nowrap">
                            <Tooltip label="Test connection">
                              <ActionIcon
                                size="sm"
                                variant="subtle"
                                color="neutral"
                                aria-label={`Test connection ${importField(item, "id") || i + 1}`}
                                disabled={
                                  !testable(i) || t?.state === "running"
                                }
                                onClick={() => testRow(text, i)}
                              >
                                <IconPlugConnected size={14} />
                              </ActionIcon>
                            </Tooltip>
                            {t?.state === "running" ? (
                              <Loader size={12} aria-label="Testing" />
                            ) : t?.state === "ok" ? (
                              <Badge size="xs" color="green" variant="light">
                                Connected
                              </Badge>
                            ) : t?.state === "failed" ? (
                              <Tooltip
                                label={t.error}
                                multiline
                                w={360}
                                events={{
                                  hover: true,
                                  focus: true,
                                  touch: true,
                                }}
                              >
                                <Badge
                                  size="xs"
                                  color="red"
                                  variant="light"
                                  tabIndex={0}
                                  aria-label={`Failed: ${t.error}`}
                                  style={{ cursor: "help" }}
                                >
                                  Failed
                                </Badge>
                              </Tooltip>
                            ) : null}
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </ScrollArea.Autosize>
          </Panel>
        )}
        {importError && (
          <Alert color="red" icon={<IconAlertTriangle size={16} />}>
            {importError}
          </Alert>
        )}
        <Group justify="space-between" mt="xs">
          <Group gap="xs">
            <Text size="xs" c="dimmed">
              {!items
                ? ""
                : pending
                  ? "Validating…"
                  : errorCount > 0
                    ? `${errorCount} of ${items.length} row${items.length === 1 ? "" : "s"} need fixing`
                    : check?.state === "done"
                      ? `${items.length} connection${items.length === 1 ? "" : "s"} ready`
                      : ""}
            </Text>
            {items?.some((_, i) => testable(i)) && (
              <Button
                size="xs"
                variant="default"
                leftSection={<IconPlugConnected size={14} />}
                onClick={testAll}
                loading={testing}
              >
                Test all
              </Button>
            )}
          </Group>
          <Group gap="xs">
            {failedTests > 0 && !testing && (
              <Text size="xs" c="var(--warning)">
                {failedTests} connection{failedTests === 1 ? "" : "s"} failed
                its test
              </Text>
            )}
            <Button variant="subtle" color="neutral" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={submit}
              loading={importing}
              disabled={!ready}
              leftSection={<IconUpload size={16} />}
            >
              Import{items && ready ? ` ${items.length}` : ""}
            </Button>
          </Group>
        </Group>
      </Stack>
    </Modal>
  );
}

const REENTER_PASSWORD =
  "Re-enter the password when changing anything other than the name, environment or schemas";

function ConnectionModal({
  connection,
  copyFrom,
  onClose,
  onSaved,
}: {
  connection: ConnectionAdminView | null;
  copyFrom: ConnectionAdminView[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const environments = useEnvironments();
  const isNew = !connection;
  const [f, setF] = useState({
    id: connection?.id ?? "",
    name: connection?.name ?? "",
    env: connection?.env ?? "",
    type: connection?.type ?? "postgres",
    host: connection?.host ?? "",
    port: connection?.port ? String(connection.port) : "",
    database: connection?.database ?? "",
    username: connection?.username ?? "",
    password: "",
    schema: connection?.schema ?? "",
    uri: "",
  });
  const [schemas, setSchemas] = useState<string[]>(connection?.schemas ?? []);
  // Explicit removal of a stored secret — a blank field means "keep it".
  const [clear, setClear] = useState({ password: false, uri: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);

  // Prefill a new connection from an existing one. Secrets are never copied
  // (the client never has them), and the ID must be a fresh one.
  const copyConnection = (src: ConnectionAdminView) => {
    setF({
      id: "",
      name: `${src.name} (copy)`,
      env: src.env,
      type: src.type,
      host: src.host ?? "",
      port: src.port ? String(src.port) : "",
      database: src.database ?? "",
      username: src.username ?? "",
      password: "",
      schema: src.schema ?? "",
      uri: "",
    });
    setSchemas(src.schemas ?? []);
    setErrors({});
    setFormError(null);
    setTestResult(null);
  };

  const field = (key: keyof typeof f) => ({
    value: f[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.currentTarget.value;
      setF((p) => ({ ...p, [key]: value }));
      setErrors((e) => (e[key] ? {} : e));
      setTestResult(null);
    },
    error: errors[key],
  });

  const buildBody = (): Omit<ConnectionInput, "id"> => {
    const opt = (v: string) => v.trim() || undefined;
    return {
      name: f.name.trim(),
      env: f.env.trim(),
      type: f.type as ConnectionInput["type"],
      host: opt(f.host),
      port: f.port ? Number(f.port) : undefined,
      database: opt(f.database),
      username: opt(f.username),
      // Blank keeps the stored secret (server side).
      password: f.password || undefined,
      schema: opt(f.schema),
      schemas: schemas.length ? schemas : undefined,
      uri: f.uri || undefined,
    };
  };

  // Server errors read "<field>: <problem>" — put them on the field.
  const showServerError = (err: any) => {
    const msg: string = err?.message ?? String(err);
    const m = /^(\w+): (.*)$/.exec(msg);
    if (m && m[1] in f) setErrors({ [m[1]]: m[2] });
    else if (/password/i.test(msg)) setErrors({ password: msg });
    else setFormError(msg);
  };

  const submit = async () => {
    setSaving(true);
    setErrors({});
    setFormError(null);
    const body = buildBody();
    try {
      if (isNew) await api.createConnection({ ...body, id: f.id.trim() });
      else
        await api.updateConnection(connection.id, {
          ...body,
          clearPassword: clear.password || undefined,
          clearUri: clear.uri || undefined,
        });
      notifications.show({
        message: isNew ? "Connection added" : "Connection updated",
        color: "green",
      });
      onSaved();
    } catch (err: any) {
      showServerError(err);
    } finally {
      setSaving(false);
    }
  };

  // Tests the form as typed, before saving. Same password rule as Save.
  const test = async () => {
    setErrors({});
    setFormError(null);
    setTestResult(null);
    if (reenterPassword) {
      setErrors({ password: REENTER_PASSWORD });
      return;
    }
    setTesting(true);
    try {
      setTestResult(
        await api.testConnectionDraft({
          ...buildBody(),
          id: isNew ? undefined : connection.id,
          clearPassword: clear.password || undefined,
          clearUri: clear.uri || undefined,
        }),
      );
    } catch (err: any) {
      showServerError(err);
    } finally {
      setTesting(false);
    }
  };

  // The server keeps a stored password only when name, env or the schema list
  // changed (plus `schema`, except on Elasticsearch where it is the protocol) —
  // anything else could point the password elsewhere. Mirror that here.
  const reenterPassword =
    !isNew &&
    connection.passwordSet &&
    !f.password &&
    !clear.password &&
    (f.type !== connection.type ||
      f.host.trim() !== (connection.host ?? "") ||
      f.port !== (connection.port ? String(connection.port) : "") ||
      f.database.trim() !== (connection.database ?? "") ||
      f.username.trim() !== (connection.username ?? "") ||
      !!f.uri ||
      clear.uri ||
      (f.type === "elasticsearch" &&
        f.schema.trim() !== (connection.schema ?? "")));

  // Production rail (server 422s too): relabelling a production connection to a
  // non-production env would lift forced masking and the direct-write block.
  const prodLocked = !isNew && isProductionEnv(connection.env);

  const secretPlaceholder = (set: boolean | undefined) =>
    set ? SECRET_PLACEHOLDER : "Not set";

  // Props for a write-only field: a Clear/Undo link while a value is stored.
  const secretField = (
    key: "password" | "uri",
    set: boolean | undefined,
    hint?: ReactNode,
  ) => {
    const clearing = clear[key];
    const toggle = set && (
      <Anchor
        component="button"
        type="button"
        size="xs"
        onClick={() => {
          setClear((c) => ({ ...c, [key]: !c[key] }));
          setF((p) => ({ ...p, [key]: "" }));
        }}
      >
        {clearing ? "Undo clear" : "Clear stored value"}
      </Anchor>
    );
    return {
      ...field(key),
      disabled: clearing,
      placeholder: clearing
        ? "Will be cleared on save"
        : secretPlaceholder(set),
      description:
        hint || toggle ? (
          <>
            {hint} {toggle}
          </>
        ) : undefined,
    };
  };

  return (
    <Modal
      opened
      onClose={onClose}
      title={isNew ? "Add connection" : `Edit ${connection.name}`}
      size="lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Stack gap="sm">
          {isNew && copyFrom.length > 0 && (
            <Select
              label="Copy from"
              inputWrapperOrder={BELOW}
              description="Password and URI are not copied — enter them again."
              placeholder="Start from an existing connection"
              searchable
              allowDeselect={false}
              data={copyFrom.map((c) => ({
                value: c.id,
                label: `${c.name} (${c.env})`,
              }))}
              value={null}
              onChange={(id) =>
                copyConnection(copyFrom.find((c) => c.id === id)!)
              }
            />
          )}
          <SimpleGrid cols={2} spacing="sm">
            <TextInput
              label="ID"
              inputWrapperOrder={BELOW}
              description="Letters, digits, _ or -. Cannot be changed."
              required
              disabled={!isNew}
              {...field("id")}
              styles={{ input: { fontFamily: "var(--font-mono)" } }}
            />
            <TextInput label="Name" required {...field("name")} />
            <Autocomplete
              label="Environment"
              inputWrapperOrder={BELOW}
              description={
                prodLocked
                  ? "Production — can only move to another production environment"
                  : "Pick one or type a new name"
              }
              required
              data={
                prodLocked ? environments.filter(isProductionEnv) : environments
              }
              value={f.env}
              onChange={(v) => setF((p) => ({ ...p, env: v }))}
              error={errors.env}
            />
            <Select
              label="Type"
              required
              allowDeselect={false}
              data={DB_TYPES}
              value={f.type}
              onChange={(v) => {
                if (!v) return;
                setF((p) => ({ ...p, type: v as typeof p.type }));
                setTestResult(null);
              }}
            />
            <TextInput label="Host" {...field("host")} />
            <TextInput
              label="Port"
              type="number"
              min={1}
              max={65535}
              {...field("port")}
            />
            <TextInput label="Database" {...field("database")} />
            <TextInput
              label="Username"
              autoComplete="off"
              {...field("username")}
            />
            <PasswordInput
              label="Password"
              inputWrapperOrder={BELOW}
              required={reenterPassword}
              autoComplete="new-password"
              {...secretField(
                "password",
                connection?.passwordSet,
                reenterPassword && REENTER_PASSWORD,
              )}
            />
            <TextInput label="Default schema" {...field("schema")} />
          </SimpleGrid>
          <TagsInput
            label="Schemas"
            inputWrapperOrder={BELOW}
            description="Limit the schema browser to these (Enter to add). Empty = all."
            value={schemas}
            onChange={setSchemas}
            error={errors.schemas}
          />
          <PasswordInput
            label="Connection URI"
            inputWrapperOrder={BELOW}
            autoComplete="off"
            {...secretField(
              "uri",
              connection?.uriSet,
              "Optional connection string; stored encrypted, never shown again",
            )}
          />
          {formError && (
            <Alert color="red" icon={<IconAlertTriangle size={16} />}>
              {formError}
            </Alert>
          )}
          {testResult && (
            <Alert
              color={testResult.ok ? "green" : "red"}
              icon={
                testResult.ok ? (
                  <IconCheck size={16} />
                ) : (
                  <IconAlertTriangle size={16} />
                )
              }
            >
              {testResult.ok
                ? "Connected"
                : `Could not connect: ${testResult.error ?? "unknown error"}`}
            </Alert>
          )}
          <Group justify="flex-end" mt="xs">
            <Button variant="subtle" color="neutral" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={test}
              loading={testing}
              disabled={saving}
            >
              Test connection
            </Button>
            <Button type="submit" loading={saving}>
              {isNew ? "Add connection" : "Save"}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

function DeleteConnectionModal({
  connection,
  onClose,
  onDeleted,
}: {
  connection: ConnectionAdminView | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!connection) return;
    setDeleting(true);
    try {
      await api.deleteConnection(connection.id);
      notifications.show({ message: "Connection deleted", color: "green" });
      onClose();
      onDeleted();
    } catch (err) {
      notifyError(err, "Settings");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      opened={!!connection}
      onClose={onClose}
      title="Delete connection"
      size="sm"
    >
      <Text size="sm" mb="lg">
        Delete <strong>{connection?.name}</strong> (
        <Text span ff="monospace" size="sm">
          {connection?.id}
        </Text>
        )? Open tabs on it stop working, and saved queries that use it can no
        longer run.
      </Text>
      <Group justify="flex-end">
        <Button variant="subtle" color="neutral" onClick={onClose}>
          Cancel
        </Button>
        <Button color="red" onClick={handleDelete} loading={deleting}>
          Delete connection
        </Button>
      </Group>
    </Modal>
  );
}

// ═══════════════════════════════════════
// ── AI Chat Log Tab ──
// ═══════════════════════════════════════

function AiChatLogTab() {
  const [entries, setEntries] = useState<AiChatLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selected, setSelected] = useState<AiChatLogEntry | null>(null);
  const [q, setQ] = useState("");
  // The search that was actually run; paging and Refresh use this, not the box.
  const [appliedQ, setAppliedQ] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  const search = () => {
    setAppliedQ(q.trim());
    loadLog(0, { q: q.trim() });
  };

  const loadLog = async (
    p = 0,
    o: { q?: string; from?: string; to?: string } = {},
  ) => {
    setLoading(true);
    try {
      // One extra row tells us whether there is a next page.
      const params: any = {
        limit: AUDIT_PAGE_SIZE + 1,
        offset: p * AUDIT_PAGE_SIZE,
      };
      const from = o.from ?? fromDate;
      const to = o.to ?? toDate;
      const term = o.q ?? appliedQ;
      if (from) params.from = from;
      if (to) params.to = to + "T23:59:59";
      if (status !== "all") params.status = status;
      if (term) params.q = term;
      const data = await api.getAiChatLog(params);
      setEntries(data.slice(0, AUDIT_PAGE_SIZE));
      setHasMore(data.length > AUDIT_PAGE_SIZE);
      setPage(p);
    } catch (err: any) {
      notifyError(err, "Settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLog();
  }, []);

  return (
    <>
      <Text size="xs" c="dimmed" mb="md">
        Every AI query generation is recorded — the full prompt sent (schema
        context + request) and the model's response — for prompt tuning and
        optimization. Schema metadata only; no row data is sent or stored.
      </Text>

      {/* Filters */}
      <Group justify="space-between" mb="sm" wrap="wrap">
        <Group gap="xs">
          <Select
            size="xs"
            value={status}
            onChange={(v) => setStatus(v || "all")}
            data={[
              { value: "all", label: "All outcomes" },
              { value: "success", label: "Success only" },
              { value: "error", label: "Errors only" },
            ]}
            style={{ width: 150 }}
          />
          <TextInput
            size="xs"
            placeholder="Search user, prompt, query…"
            aria-label="Search AI log"
            leftSection={<IconSearch size={14} />}
            value={q}
            onChange={(e) => setQ(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") search();
            }}
            style={{ width: 220 }}
          />
          <TextInput
            size="xs"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.currentTarget.value)}
            style={{ width: 140 }}
          />
          <TextInput
            size="xs"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.currentTarget.value)}
            style={{ width: 140 }}
          />
          <Button size="xs" variant="light" onClick={search} loading={loading}>
            Search
          </Button>
          {(fromDate || toDate || q || appliedQ) && (
            <Button
              size="xs"
              variant="subtle"
              color="gray"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setQ("");
                setAppliedQ("");
                loadLog(0, { q: "", from: "", to: "" });
              }}
            >
              Clear
            </Button>
          )}
        </Group>
        <Button
          size="xs"
          variant="subtle"
          leftSection={<IconRefresh size={14} />}
          onClick={() => loadLog(page)}
          loading={loading}
        >
          Refresh
        </Button>
      </Group>

      <Text size="xs" c="dimmed" mb="sm">
        {entries.length === 0
          ? "0 generations"
          : `Generations ${page * AUDIT_PAGE_SIZE + 1}–${page * AUDIT_PAGE_SIZE + entries.length}`}
      </Text>

      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
        }}
      >
        <div>
          <Table
            highlightOnHover
            verticalSpacing="sm"
            horizontalSpacing="lg"
            layout="fixed"
          >
            <Table.Thead style={{ background: "var(--surface2)" }}>
              <Table.Tr>
                <Table.Th style={{ width: 180 }}>Timestamp</Table.Th>
                <Table.Th style={{ width: 230 }}>User</Table.Th>
                <Table.Th>Prompt</Table.Th>
                <Table.Th style={{ width: 130 }}>Status</Table.Th>
                <Table.Th style={{ width: 90, textAlign: "right" }}>
                  Tokens
                </Table.Th>
                <Table.Th style={{ width: 90, textAlign: "right" }}>
                  Latency
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {entries.map((e) => (
                <Table.Tr
                  key={e.id}
                  onClick={() => setSelected(e)}
                  style={{ cursor: "pointer" }}
                >
                  <Table.Td style={{ verticalAlign: "top" }}>
                    <Text size="xs" ff="monospace" c="dimmed">
                      {new Date(e.timestamp + "Z").toLocaleString()}
                    </Text>
                  </Table.Td>
                  <Table.Td style={{ verticalAlign: "top" }}>
                    <Group gap="xs" wrap="nowrap">
                      <Avatar
                        size={28}
                        radius="xl"
                        color="primary"
                        variant="light"
                      >
                        {getInitials(e.userEmail)}
                      </Avatar>
                      <Text size="xs" fw={600} truncate>
                        {e.userEmail}
                      </Text>
                    </Group>
                  </Table.Td>
                  <Table.Td style={{ verticalAlign: "top" }}>
                    <Text
                      size="xs"
                      c="var(--text)"
                      style={{
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                        lineHeight: 1.45,
                        wordBreak: "break-word",
                      }}
                    >
                      {e.prompt}
                    </Text>
                  </Table.Td>
                  <Table.Td style={{ verticalAlign: "top" }}>
                    <Badge
                      size="sm"
                      radius="sm"
                      color={e.status === "success" ? "green" : "red"}
                      variant="light"
                      style={{ overflow: "visible" }}
                    >
                      {e.status}
                    </Badge>
                  </Table.Td>
                  <Table.Td
                    style={{ verticalAlign: "top", textAlign: "right" }}
                  >
                    <Text size="xs" ff="monospace" c="dimmed">
                      {e.totalTokens ?? "—"}
                    </Text>
                  </Table.Td>
                  <Table.Td
                    style={{ verticalAlign: "top", textAlign: "right" }}
                  >
                    <Text size="xs" ff="monospace" c="dimmed">
                      {e.latencyMs != null ? `${e.latencyMs}ms` : "—"}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
              {entries.length === 0 && !loading && (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text ta="center" c="dimmed" py="lg">
                      No AI generations logged yet
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </div>
      </div>

      {(page > 0 || hasMore) && (
        <Group justify="flex-end" gap="xs" mt="sm">
          <Button
            size="xs"
            variant="subtle"
            disabled={page === 0 || loading}
            onClick={() => loadLog(page - 1)}
          >
            Previous
          </Button>
          <Text size="xs" c="dimmed">
            Page {page + 1}
          </Text>
          <Button
            size="xs"
            variant="subtle"
            disabled={!hasMore || loading}
            onClick={() => loadLog(page + 1)}
          >
            Next
          </Button>
        </Group>
      )}

      <AiChatDetailModal entry={selected} onClose={() => setSelected(null)} />
    </>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      size="xs"
      fw={800}
      tt="uppercase"
      c="var(--text)"
      style={{
        letterSpacing: 0.5,
        borderBottom: "1px solid var(--border)",
        paddingBottom: 4,
        marginTop: 4,
      }}
    >
      {children}
    </Text>
  );
}

function copyChatText(text: string) {
  const done = () =>
    notifications.show({
      message: "Copied to clipboard",
      color: "teal",
      autoClose: 1500,
    });
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(done)
      .catch(() => done());
  } else {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    done();
  }
}

function CodeBlock({
  label,
  value,
  collapsible = false,
  defaultOpen = true,
  accent,
}: {
  label: string;
  value?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
  accent?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!value) return null;
  const lines = value.split("\n").length;

  return (
    <div>
      <Group justify="space-between" gap={6} mb={3} wrap="nowrap">
        <Group
          gap={6}
          wrap="nowrap"
          style={{ cursor: collapsible ? "pointer" : "default", minWidth: 0 }}
          onClick={collapsible ? () => setOpen((o) => !o) : undefined}
        >
          {collapsible && (
            <IconChevronRight
              size={13}
              color="var(--mantine-color-dimmed)"
              style={{
                transform: open ? "rotate(90deg)" : "none",
                transition: "transform .15s",
                flexShrink: 0,
              }}
            />
          )}
          <Text
            size="xs"
            fw={700}
            tt="uppercase"
            c={accent || "dimmed"}
            style={{ whiteSpace: "nowrap" }}
          >
            {label}
          </Text>
          <Text
            size="xs"
            c="dimmed"
            style={{ fontSize: 10, whiteSpace: "nowrap" }}
          >
            {value.length.toLocaleString()} chars · {lines}{" "}
            {lines === 1 ? "line" : "lines"}
          </Text>
        </Group>
        <Tooltip label="Copy">
          <ActionIcon
            size="sm"
            variant="subtle"
            color="gray"
            onClick={() => copyChatText(value)}
            style={{ flexShrink: 0 }}
          >
            <IconCopy size={13} />
          </ActionIcon>
        </Tooltip>
      </Group>
      <Collapse in={open}>
        <div
          style={{
            background: "var(--surface2)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            padding: "10px 14px",
            fontFamily: "var(--font-mono)",
            fontSize: 12,
            lineHeight: 1.6,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            maxHeight: 320,
            overflow: "auto",
          }}
        >
          {value}
        </div>
      </Collapse>
    </div>
  );
}

function AiChatDetailModal({
  entry,
  onClose,
}: {
  entry: AiChatLogEntry | null;
  onClose: () => void;
}) {
  if (!entry) return null;

  return (
    <Modal
      opened={!!entry}
      onClose={onClose}
      title="AI Generation Detail"
      size="xl"
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Group gap="lg" wrap="wrap">
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              Timestamp
            </Text>
            <Text size="sm" ff="monospace">
              {new Date(entry.timestamp + "Z").toLocaleString()}
            </Text>
          </div>
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              User
            </Text>
            <Text size="sm">{entry.userEmail}</Text>
          </div>
          <div>
            <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
              Status
            </Text>
            <Badge
              color={entry.status === "success" ? "green" : "red"}
              variant="light"
            >
              {entry.status}
            </Badge>
          </div>
          {entry.model && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Model
              </Text>
              <Text size="sm" ff="monospace">
                {entry.model}
              </Text>
            </div>
          )}
        </Group>

        <Group gap="lg" wrap="wrap">
          {entry.connectionId && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Connection
              </Text>
              <Text size="sm" ff="monospace">
                {entry.connectionId} {entry.dbType ? `· ${entry.dbType}` : ""}
              </Text>
            </div>
          )}
          {entry.latencyMs != null && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Latency
              </Text>
              <Text size="sm" ff="monospace">
                {entry.latencyMs}ms
              </Text>
            </div>
          )}
          {entry.totalTokens != null && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Tokens
              </Text>
              <Text size="sm" ff="monospace">
                {entry.totalTokens} total
                {entry.promptTokens != null
                  ? ` (${entry.promptTokens} in / ${entry.completionTokens} out)`
                  : ""}
              </Text>
            </div>
          )}
          {entry.tablesProvided != null && (
            <div>
              <Text size="xs" c="dimmed" fw={700} tt="uppercase" mb={2}>
                Schema
              </Text>
              <Text size="sm" ff="monospace">
                {entry.tablesProvided}
                {entry.totalTables != null ? `/${entry.totalTables}` : ""}{" "}
                tables{entry.schemaTruncated ? " (truncated)" : ""}
              </Text>
            </div>
          )}
        </Group>

        <SectionLabel>1 · The request</SectionLabel>
        <CodeBlock
          label="User Prompt (plain English)"
          value={entry.prompt}
          accent="var(--accent-text)"
        />

        <SectionLabel>2 · What we sent to the model</SectionLabel>
        <Text size="xs" c="dimmed" mt={-6}>
          This is the exact prompt and context the model received. Schema
          metadata only — no row data.
        </Text>
        <CodeBlock
          label="System Prompt (instructions)"
          value={entry.systemPrompt}
          collapsible
          defaultOpen={false}
        />
        <CodeBlock
          label="User Message — schema context + request"
          value={entry.userMessage}
          collapsible
          defaultOpen={false}
        />

        <SectionLabel>3 · What came back</SectionLabel>
        {entry.errorMessage && (
          <div
            style={{
              background: "color-mix(in srgb, var(--error) 6%, transparent)",
              border:
                "1px solid color-mix(in srgb, var(--error) 20%, transparent)",
              borderRadius: "var(--radius-md)",
              padding: 12,
            }}
          >
            <Text size="xs" fw={700} c="red" tt="uppercase" mb={2}>
              Error
            </Text>
            <Text size="sm">{entry.errorMessage}</Text>
          </div>
        )}
        <CodeBlock
          label="Generated Query"
          value={entry.generatedQuery}
          accent="var(--accent-text)"
        />
        {entry.explanation && (
          <CodeBlock label="Explanation" value={entry.explanation} />
        )}
        <CodeBlock
          label="Raw Model Response (JSON)"
          value={entry.responseRaw}
          collapsible
          defaultOpen={false}
        />
      </div>

      <Group justify="flex-end" mt="lg">
        <Button variant="subtle" color="gray" onClick={onClose}>
          Close
        </Button>
      </Group>
    </Modal>
  );
}
