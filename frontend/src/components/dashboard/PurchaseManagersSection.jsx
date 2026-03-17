import { useState, useEffect } from "react";
import { Search, Download, Loader2, Users, Building, Globe, Filter, ChevronLeft, ChevronRight, Sparkles, Database, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/sonner";
import { api } from "@/lib/api";

export function PurchaseManagersSection({ productName, sessionId }) {
  const [dbStatus, setDbStatus] = useState(null);
  
  // Industry mapping from AI
  const [industryMapping, setIndustryMapping] = useState(null);
  const [mappingLoading, setMappingLoading] = useState(false);
  
  // Search results
  const [summary, setSummary] = useState(null);
  const [leads, setLeads] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  
  // Filters
  const [selectedIndustries, setSelectedIndustries] = useState([]);
  const [selectedCountries, setSelectedCountries] = useState([]);
  const [keywordFilter, setKeywordFilter] = useState("");

  // Check database status on mount
  useEffect(() => {
    checkDatabaseStatus();
  }, []);

  const checkDatabaseStatus = async () => {
    try {
      const response = await api.get("/purchase-managers/status");
      setDbStatus(response.data);
    } catch (error) {
      setDbStatus({ total_records: 0 });
    }
  };

  const mapProductToIndustries = async () => {
    if (!productName) {
      toast.error("Please generate a product report first");
      return;
    }
    
    setMappingLoading(true);
    try {
      const response = await api.post(`/purchase-managers/map-industries?product_name=${encodeURIComponent(productName)}&session_id=${sessionId || 'pm-map'}`);
      setIndustryMapping(response.data);
      
      // Auto-select high relevance industries
      const highRelevance = response.data.relevant_industries
        ?.filter(i => i.relevance === "High")
        .map(i => i.industry) || [];
      setSelectedIndustries(highRelevance);
      
      toast.success("Industries mapped! Click 'Search Leads' to find purchase managers.");
    } catch (error) {
      toast.error("Failed to map industries");
    } finally {
      setMappingLoading(false);
    }
  };

  const searchLeads = async (page = 1) => {
    setSearchLoading(true);
    try {
      // Get summary first
      const summaryResponse = await api.post("/purchase-managers/summary", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || productName,
        page: 1,
        page_size: 50
      });
      setSummary(summaryResponse.data);
      
      // Get paginated results
      const searchResponse = await api.post("/purchase-managers/search", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || productName,
        page: page,
        page_size: 50
      });
      
      setLeads(searchResponse.data.results);
      setTotalPages(searchResponse.data.total_pages);
      setTotalCount(searchResponse.data.total_count);
      setCurrentPage(page);
      
    } catch (error) {
      toast.error("Search failed");
    } finally {
      setSearchLoading(false);
    }
  };

  const exportLeads = async () => {
    try {
      const response = await api.post("/purchase-managers/export", {
        product_name: productName,
        industries: selectedIndustries.length > 0 ? selectedIndustries : null,
        countries: selectedCountries.length > 0 ? selectedCountries : null,
        keywords: keywordFilter || productName,
        page: 1,
        page_size: 1000
      });
      
      // Download CSV
      const blob = new Blob([response.data.csv_data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `purchase_managers_${productName.replace(/\s+/g, '_')}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast.success(`Exported ${response.data.record_count} leads`);
    } catch (error) {
      toast.error("Export failed");
    }
  };

  const toggleIndustry = (industry) => {
    setSelectedIndustries(prev => 
      prev.includes(industry) 
        ? prev.filter(i => i !== industry)
        : [...prev, industry]
    );
  };

  const toggleCountry = (country) => {
    setSelectedCountries(prev => 
      prev.includes(country) 
        ? prev.filter(c => c !== country)
        : [...prev, country]
    );
  };

  // No data state
  if (!dbStatus || dbStatus.total_records === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
          <Database className="h-10 w-10 text-slate-400" />
        </div>
        <h3 className="text-xl font-semibold text-slate-700 mb-2">No Purchase Managers Data</h3>
        <p className="text-slate-500 max-w-md mx-auto">
          The purchase managers database is not yet configured. Please contact the administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Database Stats Header */}
      <div className="bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 rounded-2xl p-6 border border-green-200">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Global Purchase Managers Database</h3>
            <p className="text-sm text-slate-600">Find decision-makers for <span className="font-semibold text-green-700">{productName || "your product"}</span></p>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-green-700">{dbStatus.total_records?.toLocaleString()}</p>
            <p className="text-xs text-slate-600 mt-1">Total Contacts</p>
          </div>
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-emerald-700">{dbStatus.unique_industries}</p>
            <p className="text-xs text-slate-600 mt-1">Industries</p>
          </div>
          <div className="bg-white/70 backdrop-blur rounded-xl p-4 text-center border border-green-100">
            <p className="text-3xl font-bold text-teal-700">{dbStatus.unique_countries}</p>
            <p className="text-xs text-slate-600 mt-1">Countries</p>
          </div>
        </div>
      </div>

      {/* Step 1: Map Product to Industries */}
      {!industryMapping && (
        <div className="text-center py-12">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center">
            <Sparkles className="h-10 w-10 text-green-600" />
          </div>
          <h3 className="text-xl font-semibold text-slate-800 mb-2">Discover Relevant Buyers</h3>
          <p className="text-slate-500 mb-6 max-w-md mx-auto">
            AI will identify industries most likely to purchase <strong>{productName || "your product"}</strong>
          </p>
          <Button 
            onClick={mapProductToIndustries}
            disabled={mappingLoading || !productName}
            className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all"
          >
            {mappingLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Analyzing Industries...
              </>
            ) : (
              <>
                <TrendingUp className="mr-2 h-5 w-5" />
                Find Buyers
              </>
            )}
          </Button>
        </div>
      )}

      {/* Industry Mapping Results */}
      {industryMapping && (
        <Card className="border-green-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Filter className="h-5 w-5 text-green-600" />
                Relevant Industries
                <span className="text-xs font-normal text-slate-500">(click to select/deselect)</span>
              </h4>
              <div className="flex flex-wrap gap-2">
                {industryMapping.relevant_industries?.map((ind, idx) => (
                  <button
                    key={idx}
                    onClick={() => toggleIndustry(ind.industry)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedIndustries.includes(ind.industry)
                        ? "bg-green-600 text-white shadow-md"
                        : ind.relevance === "High" 
                          ? "bg-green-100 text-green-700 hover:bg-green-200 border border-green-200"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
                    }`}
                    title={ind.use_case}
                  >
                    {ind.industry}
                    {ind.relevance === "High" && !selectedIndustries.includes(ind.industry) && (
                      <span className="ml-1">★</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Country Filter */}
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <Globe className="h-4 w-4 text-green-600" />
                Filter by Country
              </h4>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-slate-50 rounded-lg">
                {dbStatus?.countries?.slice(0, 30).map((country, idx) => (
                  <button
                    key={idx}
                    onClick={() => toggleCountry(country)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                      selectedCountries.includes(country)
                        ? "bg-green-600 text-white"
                        : "bg-white text-slate-600 hover:bg-green-50 border border-slate-200"
                    }`}
                  >
                    {country}
                  </button>
                ))}
              </div>
            </div>

            {/* Keyword Filter & Search Button */}
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <Label className="text-sm font-medium text-slate-700">Additional Keywords</Label>
                <Input
                  value={keywordFilter}
                  onChange={(e) => setKeywordFilter(e.target.value)}
                  placeholder="e.g., organic, bulk, wholesale"
                  className="mt-1"
                />
              </div>
              <Button 
                onClick={() => searchLeads(1)}
                disabled={searchLoading}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 font-semibold"
              >
                {searchLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <Search className="mr-2 h-5 w-5" />
                    Search Leads
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Results */}
      {summary && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-5 text-center border border-blue-200">
              <Users className="h-8 w-8 mx-auto text-blue-600 mb-2" />
              <p className="text-3xl font-bold text-blue-700">{summary.total_leads?.toLocaleString()}</p>
              <p className="text-xs text-blue-600 font-medium">Decision Makers</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 text-center border border-green-200">
              <Building className="h-8 w-8 mx-auto text-green-600 mb-2" />
              <p className="text-3xl font-bold text-green-700">{summary.total_companies?.toLocaleString()}</p>
              <p className="text-xs text-green-600 font-medium">Companies</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-5 text-center border border-purple-200">
              <Filter className="h-8 w-8 mx-auto text-purple-600 mb-2" />
              <p className="text-3xl font-bold text-purple-700">{summary.industries_count}</p>
              <p className="text-xs text-purple-600 font-medium">Industries</p>
            </div>
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-5 text-center border border-orange-200">
              <Globe className="h-8 w-8 mx-auto text-orange-600 mb-2" />
              <p className="text-3xl font-bold text-orange-700">{summary.countries_count}</p>
              <p className="text-xs text-orange-600 font-medium">Countries</p>
            </div>
          </div>

          {/* Summary Table */}
          <Card className="border-slate-200">
            <CardContent className="pt-6">
              <h4 className="text-lg font-semibold text-slate-800 mb-4">Breakdown by Industry & Country</h4>
              <div className="overflow-x-auto max-h-64 rounded-lg border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 sticky top-0">
                    <tr>
                      <th className="py-3 px-4 text-left font-semibold text-slate-700">Industry</th>
                      <th className="py-3 px-4 text-left font-semibold text-slate-700">Country</th>
                      <th className="py-3 px-4 text-right font-semibold text-slate-700">Companies</th>
                      <th className="py-3 px-4 text-right font-semibold text-slate-700">Decision Makers</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.summary?.slice(0, 25).map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-100 hover:bg-green-50/50 transition-colors">
                        <td className="py-3 px-4 font-medium text-slate-800">{row.industry || "N/A"}</td>
                        <td className="py-3 px-4 text-slate-600">{row.country || "N/A"}</td>
                        <td className="py-3 px-4 text-right text-slate-600">{row.company_count}</td>
                        <td className="py-3 px-4 text-right font-bold text-green-600">{row.decision_maker_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Leads Table */}
      {leads.length > 0 && (
        <Card className="border-slate-200">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-slate-800">
                Purchase Manager Leads
                <span className="ml-2 text-sm font-normal text-slate-500">({totalCount.toLocaleString()} total)</span>
              </h4>
              <Button 
                onClick={exportLeads}
                variant="outline"
                className="gap-2 border-green-200 text-green-700 hover:bg-green-50"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </Button>
            </div>

            <div className="overflow-x-auto border rounded-xl border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-gradient-to-r from-slate-100 to-slate-50">
                  <tr>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Name</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Title</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Company</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Industry</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Country</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">Email</th>
                    <th className="py-3 px-4 text-left font-semibold text-slate-700">LinkedIn</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead, idx) => (
                    <tr key={idx} className="border-b border-slate-100 hover:bg-green-50/30 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">{lead.first_name} {lead.last_name}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{lead.title}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-700">{lead.company}</div>
                        {lead.employees && (
                          <span className="text-xs text-slate-400">{lead.employees} employees</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-slate-100 rounded text-xs text-slate-600">{lead.industry}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 bg-green-50 rounded text-xs text-green-700 font-medium">{lead.country}</span>
                      </td>
                      <td className="py-3 px-4">
                        {lead.email && (
                          <a href={`mailto:${lead.email}`} className="text-blue-600 hover:underline text-xs">
                            {lead.email}
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {lead.linkedin_url && (
                          <a href={lead.linkedin_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs font-medium">
                            View Profile
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  Page <span className="font-semibold">{currentPage}</span> of <span className="font-semibold">{totalPages}</span>
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => searchLeads(currentPage - 1)}
                    disabled={currentPage === 1 || searchLoading}
                    className="gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => searchLeads(currentPage + 1)}
                    disabled={currentPage === totalPages || searchLoading}
                    className="gap-1"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default PurchaseManagersSection;
