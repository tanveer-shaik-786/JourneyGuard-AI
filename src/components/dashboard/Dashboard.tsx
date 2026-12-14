"use client";

import { useState, useMemo } from "react";
import {
  Users,
  Activity,
  TriangleAlert,
  Target,
  Database,
  RotateCcw,
  Download,
  FileText,
  Sparkles,
  ArrowUpRight,
  ChartNoAxesCombined,
} from "lucide-react";
import { motion, MotionConfig } from "framer-motion";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import StatCard from "./StatCard";
import RiskMeter from "./RiskMeter";
import RiskDistribution from "./RiskDistribution";
import FrictionChart from "./FrictionChart";
import CustomerTable from "./CustomerTable";
import AIInsights from "@/components/ai/AIInsights";
import {
  generateCustomers,
  analyzeCustomers,
} from "@/lib/demo-data";
import {
  formatNumber,
  formatCurrency,
  getRiskColor,
} from "@/lib/utils";
import type {
  Customer,
  NavigationTab,
  Theme,
} from "@/types/analysis";

export default function Dashboard() {
  const [activeTab, setActiveTab] =
    useState<NavigationTab>("Overview");
  const [theme, setTheme] = useState<Theme>("dark");
  const [datasetSize, setDatasetSize] = useState(1250);
  const [customers, setCustomers] = useState<Customer[]>(() =>
    generateCustomers(1250)
  );
  const [selectedId, setSelectedId] = useState("CUS-1001");
  const [seed, setSeed] = useState(42);

  const analysis = useMemo(
    () => analyzeCustomers(customers),
    [customers]
  );

  const selectedCustomer =
    customers.find((customer) => customer.id === selectedId) ||
    customers[0];

  function handleGenerate() {
    const nextSeed = seed + 1;
    const generatedCustomers = generateCustomers(
      datasetSize,
      nextSeed
    );
    setSeed(nextSeed);
    setCustomers(generatedCustomers);
    setSelectedId(generatedCustomers[0].id);
    setActiveTab("Overview");
  }

  function handleReset() {
    setCustomers([]);
    setSelectedId("");
    setActiveTab("Overview");
  }

  function handleCustomerSelect(customer: Customer) {
    setSelectedId(customer.id);
    setActiveTab("Risk Analysis");
  }

  function handleThemeChange() {
    setTheme((previous) =>
      previous === "dark" ? "light" : "dark"
    );
  }

  function handleDownload() {
    const report = {
      project: "JourneyGuard AI",
      source: "Synthetic demonstration data",
      scoringMethod: "Synthetic risk scores",
      generatedAt: new Date().toISOString(),
      ...analysis,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "journeyguard-report.json";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell" data-theme={theme}>
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        <main className="main-content">
          <Header
            theme={theme}
            activeTab={activeTab}
            onThemeChange={handleThemeChange}
          />

          {/* PAGE HEADING */}
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-primary mb-3 flex items-center gap-2 text-xs font-medium">
                <Sparkles size={15} /> CUSTOMER JOURNEY INTELLIGENCE
              </div>
              <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
                {activeTab === "Overview"
                  ? "Customer journey analysis"
                  : activeTab === "Recovery"
                    ? "Intelligent recovery center"
                    : activeTab === "Reports"
                      ? "Analysis reports"
                      : "Customer risk analysis"}
              </h1>
              <p className="text-muted mt-3 text-sm">
                Understand friction. Anticipate risk. Recover smarter.
              </p>
            </div>

            <button
              className="glass-button"
              onClick={handleDownload}
              disabled={!customers.length}
            >
              <Download size={16} /> Export report
            </button>
          </div>

          {/* DATASET CONTROL PANEL */}
          <section className="glass mb-6 flex flex-wrap items-center justify-between gap-5 p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15">
                <Database size={26} className="text-primary" />
              </div>
              <div>
                <h2 className="font-semibold">
                  {customers.length
                    ? "Synthetic customer dataset"
                    : "No active dataset"}
                </h2>
                <p className="text-muted mt-1 text-xs">
                  {formatNumber(customers.length)}
                  {" customer records · Demo mode"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                className="glass-input w-auto text-sm"
                value={datasetSize}
                aria-label="Dataset size"
                onChange={(event) =>
                  setDatasetSize(Number(event.target.value))
                }
              >
                <option value={100}>100 customers</option>
                <option value={500}>500 customers</option>
                <option value={1000}>1,000 customers</option>
                <option value={1250}>1,250 customers</option>
              </select>

              <button
                className="primary-button"
                onClick={handleGenerate}
              >
                <Sparkles size={16} />
                {customers.length
                  ? "Regenerate"
                  : "Generate data"}
              </button>

              <button
                className="glass-button"
                onClick={handleReset}
              >
                <RotateCcw size={16} /> Reset
              </button>
            </div>
          </section>

          {/* EMPTY STATE */}
          {!customers.length ? (
            <section className="glass flex min-h-[400px] flex-col items-center justify-center p-8 text-center">
              <ChartNoAxesCombined
                size={56}
                className="text-primary mb-5"
              />
              <h2 className="text-xl font-semibold">
                Ready for analysis
              </h2>
              <p className="text-muted mt-3 max-w-md text-sm">
                Generate a synthetic customer dataset to explore risk
                distribution, friction points and recovery
                recommendations.
              </p>
              <button
                className="primary-button mt-6"
                onClick={handleGenerate}
              >
                Generate sample dataset
              </button>
            </section>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* OVERVIEW PAGE */}
              {activeTab === "Overview" && (
                <>
                  <div className="stats-grid">
                    <StatCard
                      title="Customers analyzed"
                      value={formatNumber(analysis.totalCustomers)}
                      description="Total dataset records"
                      icon={Users}
                      color="#60a5fa"
                    />
                    <StatCard
                      title="Average risk score"
                      value={`${analysis.averageRisk}/100`}
                      description="Synthetic risk assessment"
                      icon={Activity}
                      color="#a78bfa"
                    />
                    <StatCard
                      title="High-risk customers"
                      value={formatNumber(
                        analysis.highRiskCustomers
                      )}
                      description="High and critical risk"
                      icon={TriangleAlert}
                      color="#fb923c"
                    />
                    <StatCard
                      title="Recovery candidates"
                      value={formatNumber(
                        analysis.recoveryCandidates
                      )}
                      description="Customers scoring 30 or more"
                      icon={Target}
                      color="#34d399"
                    />
                  </div>

                  <div className="dashboard-grid">
                    <RiskDistribution
                      data={analysis.riskDistribution}
                    />
                    <FrictionChart data={analysis.frictionPoints} />
                  </div>

                  <AIInsights
                    summary={analysis.summary}
                    recommendations={analysis.recommendations}
                  />

                  <CustomerTable
                    customers={customers}
                    onSelectCustomer={handleCustomerSelect}
                  />
                </>
              )}

              {/* RISK ANALYSIS PAGE */}
              {activeTab === "Risk Analysis" && selectedCustomer && (
                <>
                  <div className="dashboard-grid">
                    <section className="glass p-6">
                      <h2 className="text-lg font-semibold">
                        Individual risk assessment
                      </h2>
                      <select
                        className="glass-input mt-5"
                        value={selectedCustomer.id}
                        aria-label="Select customer"
                        onChange={(event) =>
                          setSelectedId(event.target.value)
                        }
                      >
                        {customers.map((customer) => (
                          <option
                            key={customer.id}
                            value={customer.id}
                          >
                            {customer.id}
                          </option>
                        ))}
                      </select>

                      <div className="mt-6">
                        <RiskMeter
                          score={selectedCustomer.riskScore}
                        />
                      </div>
                    </section>

                    <section className="glass p-6">
                      <h2 className="text-lg font-semibold">
                        Customer intelligence
                      </h2>
                      <p className="text-primary mt-2 text-sm">
                        {selectedCustomer.id}
                      </p>

                      <div className="mt-5 grid grid-cols-2 gap-4">
                        {[
                          {
                            label: "Cart value",
                            value: formatCurrency(
                              selectedCustomer.cartValue
                            ),
                          },
                          {
                            label: "Payment failures",
                            value: selectedCustomer.paymentFailures,
                          },
                          {
                            label: "Delivery charge",
                            value: formatCurrency(
                              selectedCustomer.deliveryCharge
                            ),
                          },
                          {
                            label: "Checkout attempts",
                            value:
                              selectedCustomer.checkoutAttempts,
                          },
                        ].map((item) => (
                          <div key={item.label} className="glass p-4">
                            <p className="text-muted text-xs">
                              {item.label}
                            </p>
                            <p className="mt-2 text-xl font-semibold">
                              {item.value}
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="glass-divider mt-5 border-t pt-5">
                        <p className="text-muted text-xs">
                          Detected friction
                        </p>
                        <p className="mt-2 font-semibold">
                          {selectedCustomer.friction}
                        </p>
                        <p className="text-muted mt-3 text-sm leading-6">
                          {selectedCustomer.explanation}
                        </p>

                        <div className="mt-4 rounded-xl bg-emerald-500/10 p-4">
                          <p className="text-sm font-semibold text-emerald-500">
                            Recommended recovery
                          </p>
                          <p className="mt-2 text-sm">
                            {selectedCustomer.recovery}
                          </p>
                        </div>
                      </div>
                    </section>
                  </div>

                  <CustomerTable
                    customers={customers}
                    onSelectCustomer={handleCustomerSelect}
                  />
                </>
              )}

              {/* RECOVERY PAGE */}
              {activeTab === "Recovery" && (
                <>
                  <AIInsights
                    summary={analysis.summary}
                    recommendations={analysis.recommendations}
                  />

                  <h2 className="text-xl font-semibold">
                    Priority recovery candidates
                  </h2>

                  <div className="dashboard-grid">
                    {[...customers]
                      .filter((customer) => customer.riskScore >= 60)
                      .sort((a, b) => b.riskScore - a.riskScore)
                      .slice(0, 12)
                      .map((customer) => (
                        <section
                          key={customer.id}
                          className="glass glass-hover p-5"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="font-semibold">
                              {customer.id}
                            </h3>
                            <span
                              className="rounded-full px-3 py-1 text-xs font-medium"
                              style={{
                                color: getRiskColor(
                                  customer.riskScore
                                ),
                                background: `${getRiskColor(
                                  customer.riskScore
                                )}15`,
                              }}
                            >
                              {customer.riskScore}/100
                            </span>
                          </div>

                          <p className="text-muted mt-3 text-xs">
                            {customer.friction}
                          </p>
                          <p className="mt-3 text-sm font-medium">
                            {customer.recovery}
                          </p>
                          <p className="text-muted mt-3 text-xs leading-6">
                            {customer.explanation}
                          </p>

                          <button
                            className="glass-button mt-5"
                            onClick={() =>
                              handleCustomerSelect(customer)
                            }
                          >
                            View customer <ArrowUpRight size={15} />
                          </button>
                        </section>
                      ))}
                  </div>
                </>
              )}

              {/* REPORTS PAGE */}
              {activeTab === "Reports" && (
                <section className="glass p-7">
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/15">
                      <FileText
                        size={26}
                        className="text-primary"
                      />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold">
                        Customer journey report
                      </h2>
                      <p className="text-muted mt-1 text-xs">
                        Synthetic dataset analysis
                      </p>
                    </div>
                  </div>

                  <div className="mt-7 grid grid-cols-2 gap-4">
                    {[
                      {
                        label: "Customers analyzed",
                        value: analysis.totalCustomers,
                      },
                      {
                        label: "Average risk score",
                        value: `${analysis.averageRisk}/100`,
                      },
                      {
                        label: "High-risk customers",
                        value: analysis.highRiskCustomers,
                      },
                      {
                        label: "Recovery candidates",
                        value: analysis.recoveryCandidates,
                      },
                    ].map((item) => (
                      <div key={item.label} className="glass p-5">
                        <p className="text-muted text-xs">
                          {item.label}
                        </p>
                        <p className="mt-2 text-2xl font-bold">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <p className="text-muted mt-7 text-sm leading-7">
                    {analysis.summary}
                  </p>

                  <button
                    className="primary-button mt-6"
                    onClick={handleDownload}
                  >
                    <Download size={17} /> Download JSON report
                  </button>
                </section>
              )}
            </motion.div>
          )}

          {/* FOOTER */}
          <footer className="text-muted mt-8 text-center text-xs">
            JourneyGuard AI · Customer Journey Intelligence ·
            Prototype V0.1
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
}
