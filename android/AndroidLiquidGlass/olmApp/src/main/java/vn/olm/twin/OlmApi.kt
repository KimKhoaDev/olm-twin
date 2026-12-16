package vn.olm.twin

import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

data class OlmSubjectItem(val id: Int, val title: String)

data class OlmCourseItem(
    val id: Long,
    val name: String,
    val grade: Int,
    val countCate: Int,
    val totalContest: Int,
    val subjectTitle: String,
    val subjectId: Int
)

data class OlmCategoryItem(
    val id: Long,
    val title: String,
    val children: List<OlmCategoryItem>
)

data class OlmUserInfo(
    val idUser: String,
    val name: String,
    val username: String,
    val stars: Int,
    val totalScore: Int,
    val isVip: Boolean,
    val schoolTitle: String
)

data class OlmStatItem(val title: String, val score10: String, val grade: Int, val timeInit: String)

data class OlmDiscussItem(
    val id: String,
    val author: String,
    val title: String,
    val content: String,
    val answers: Int,
    val likes: Int
)

data class OlmClassItem(
    val id: String,
    val name: String,
    val grade: Int,
    val countStudent: Int,
    val teacherName: String,
    val zoom: String,
    val meet: String
)

object OlmApi {
    private const val GRAPHQL_URL = "https://beta.olm.vn/graphql"
    private val executor = Executors.newCachedThreadPool()
    private val mainHandler = Handler(Looper.getMainLooper())

    private fun extractLexicalNodeText(node: JSONObject, sb: StringBuilder) {
        val type = node.optString("type")
        if (type == "linebreak") {
            sb.append('\n')
            return
        }
        val tex = node.optString("equation").ifBlank { node.optString("tex") }
        if (tex.isNotBlank()) {
            sb.append(tex).append(' ')
        }
        val t = node.optString("text")
        if (t.isNotBlank()) {
            sb.append(t)
        }
        val children = node.optJSONArray("children")
        if (children != null) {
            for (i in 0 until children.length()) {
                val child = children.optJSONObject(i) ?: continue
                extractLexicalNodeText(child, sb)
            }
            if (type == "paragraph" || type == "listitem") {
                sb.append('\n')
            }
        }
    }

    private fun extractReadableText(raw: String): String {
        val trimmed = raw.trim()
        if (trimmed.startsWith("{")) {
            try {
                val obj = JSONObject(trimmed)
                val root = obj.optJSONObject("root") ?: obj
                val sb = StringBuilder()
                extractLexicalNodeText(root, sb)
                val out = sb.toString().trim()
                if (out.isNotBlank()) return out
            } catch (_: Exception) {
            }
        }
        return raw.replace(Regex("<[^>]+>"), " ").replace(Regex("\\s+"), " ").trim()
    }

    private fun postGraphql(
        query: String,
        variables: JSONObject,
        accessToken: String
    ): JSONObject {
        val url = URL(GRAPHQL_URL)
        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 12000
            readTimeout = 15000
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("User-Agent", "OLM/2.0.0 (Android; NativeTwin)")
            if (accessToken.isNotBlank()) {
                setRequestProperty("Authorization", "Bearer $accessToken")
            }
        }
        val payload = JSONObject().apply {
            put("query", query)
            put("variables", variables)
        }
        OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { writer ->
            writer.write(payload.toString())
        }
        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        val text = BufferedReader(InputStreamReader(stream ?: conn.inputStream, Charsets.UTF_8)).use {
            it.readText()
        }
        conn.disconnect()
        return JSONObject(text)
    }

    fun fetchPublicCatalog(
        grade: Int,
        callback: (List<OlmSubjectItem>, List<OlmCourseItem>, String?) -> Unit
    ) {
        executor.execute {
            try {
                val subjQuery = """
                    query listSubject(${'$'}grade: Int) {
                      listSubject(grade: ${'$'}grade) { id title }
                    }
                """.trimIndent()
                val subjResp = postGraphql(subjQuery, JSONObject().put("grade", grade), "")
                val subjArr = subjResp.optJSONObject("data")?.optJSONArray("listSubject") ?: JSONArray()
                val subjects = buildList {
                    for (i in 0 until subjArr.length()) {
                        val o = subjArr.getJSONObject(i)
                        add(OlmSubjectItem(o.optInt("id"), o.optString("title")))
                    }
                }

                val courseQuery = """
                    query recommendCourses(${'$'}grades: [Int], ${'$'}featured: Int = 1) {
                      recommendCourses(grades: ${'$'}grades, featured: ${'$'}featured) {
                        id name grade countCate totalContest
                        subject_details { id title }
                      }
                    }
                """.trimIndent()
                val vars = JSONObject()
                    .put("grades", JSONArray().put(grade))
                    .put("featured", 1)
                val courseResp = postGraphql(courseQuery, vars, "")
                val courseArr = courseResp.optJSONObject("data")?.optJSONArray("recommendCourses") ?: JSONArray()
                val courses = buildList {
                    for (i in 0 until courseArr.length()) {
                        val o = courseArr.getJSONObject(i)
                        val sd = o.optJSONObject("subject_details")
                        add(
                            OlmCourseItem(
                                id = o.optLong("id"),
                                name = o.optString("name"),
                                grade = o.optInt("grade", grade),
                                countCate = o.optInt("countCate"),
                                totalContest = o.optInt("totalContest"),
                                subjectTitle = sd?.optString("title") ?: "",
                                subjectId = sd?.optInt("id") ?: 0
                            )
                        )
                    }
                }
                mainHandler.post { callback(subjects, courses, null) }
            } catch (e: Exception) {
                mainHandler.post { callback(emptyList(), emptyList(), e.message ?: "Network error") }
            }
        }
    }

    fun fetchCourseDetail(
        courseId: Long,
        accessToken: String,
        callback: (List<OlmCategoryItem>, String?) -> Unit
    ) {
        executor.execute {
            try {
                val q = """
                    query getCourse(${'$'}id: Float!, ${'$'}id_parent: Float = 0, ${'$'}access_token: String) {
                      course: getCourse(id: ${'$'}id, access_token: ${'$'}access_token) {
                        categories(id_parent: ${'$'}id_parent) {
                          id title
                          childrens { id title }
                        }
                      }
                    }
                """.trimIndent()
                val vars = JSONObject().put("id", courseId).put("id_parent", 0)
                if (accessToken.isNotBlank()) vars.put("access_token", accessToken)
                val resp = postGraphql(q, vars, accessToken)
                val cats = resp.optJSONObject("data")
                    ?.optJSONObject("course")
                    ?.optJSONArray("categories") ?: JSONArray()
                val parsed = buildList {
                    for (i in 0 until cats.length()) {
                        val c = cats.getJSONObject(i)
                        val chArr = c.optJSONArray("childrens") ?: JSONArray()
                        val chList = buildList {
                            for (j in 0 until chArr.length()) {
                                val ch = chArr.getJSONObject(j)
                                add(OlmCategoryItem(ch.optLong("id"), ch.optString("title"), emptyList()))
                            }
                        }
                        add(OlmCategoryItem(c.optLong("id"), c.optString("title"), chList))
                    }
                }
                mainHandler.post { callback(parsed, null) }
            } catch (e: Exception) {
                mainHandler.post { callback(emptyList(), e.message ?: "Lỗi tải bài học") }
            }
        }
    }

    fun fetchUserData(
        accessToken: String,
        callback: (
            OlmUserInfo?,
            List<OlmStatItem>,
            List<OlmDiscussItem>,
            List<OlmClassItem>,
            String?
        ) -> Unit
    ) {
        executor.execute {
            try {
                val userQ = """
                    query v2GetUser(${'$'}access_token: String) {
                      v2GetUser(access_token: ${'$'}access_token) {
                        id_user name username starAllYearOfUser iVIP
                        statUser { total_score }
                        school { title }
                      }
                    }
                """.trimIndent()
                val userResp = postGraphql(userQ, JSONObject().put("access_token", accessToken), accessToken)
                val uo = userResp.optJSONObject("data")?.optJSONObject("v2GetUser")
                val user = uo?.let {
                    OlmUserInfo(
                        idUser = it.optString("id_user"),
                        name = it.optString("name"),
                        username = it.optString("username"),
                        stars = it.optInt("starAllYearOfUser"),
                        totalScore = it.optJSONObject("statUser")?.optInt("total_score") ?: 0,
                        isVip = it.optInt("iVIP") == 1 || it.optBoolean("iVIP"),
                        schoolTitle = it.optJSONObject("school")?.optString("title") ?: ""
                    )
                }

                val statQ = """
                    query listRecentStatistics(${'$'}access_token: String!) {
                      listRecentStatistics(access_token: ${'$'}access_token) {
                        score_10
                        cate { title grade static { time_init } }
                      }
                    }
                """.trimIndent()
                val statArr = postGraphql(statQ, JSONObject().put("access_token", accessToken), accessToken)
                    .optJSONObject("data")?.optJSONArray("listRecentStatistics") ?: JSONArray()
                val stats = buildList {
                    for (i in 0 until statArr.length()) {
                        val s = statArr.getJSONObject(i)
                        val c = s.optJSONObject("cate")
                        add(
                            OlmStatItem(
                                title = c?.optString("title") ?: "Bài luyện tập",
                                score10 = s.opt("score_10")?.toString() ?: "-",
                                grade = c?.optInt("grade") ?: 0,
                                timeInit = c?.optJSONObject("static")?.optString("time_init") ?: ""
                            )
                        )
                    }
                }

                val qaQ = """
                    query listDiscussPost(${'$'}access_token: String!, ${'$'}filter: DiscussPostFilter!, ${'$'}first: Int = 12) {
                      listDiscussPost(access_token: ${'$'}access_token, filter: ${'$'}filter, first: ${'$'}first) {
                        edges { node { _id title json_content answers like user { name username } } }
                      }
                    }
                """.trimIndent()
                val qaVars = JSONObject().put("access_token", accessToken).put("filter", JSONObject()).put("first", 12)
                val qaEdges = postGraphql(qaQ, qaVars, accessToken)
                    .optJSONObject("data")?.optJSONObject("listDiscussPost")?.optJSONArray("edges") ?: JSONArray()
                val posts = buildList {
                    for (i in 0 until qaEdges.length()) {
                        val n = qaEdges.getJSONObject(i).optJSONObject("node") ?: continue
                        val pu = n.optJSONObject("user")
                        val rawContent = extractReadableText(n.optString("json_content"))
                        add(
                            OlmDiscussItem(
                                id = n.optString("_id"),
                                author = pu?.optString("name")?.ifBlank { pu.optString("username") } ?: "OLM User",
                                title = n.optString("title"),
                                content = rawContent,
                                answers = n.optInt("answers"),
                                likes = n.optInt("like")
                            )
                        )
                    }
                }

                val clsQ = """
                    query listGroupOfStudent(${'$'}access_token: String!) {
                      listGroupOfStudent(access_token: ${'$'}access_token) {
                        _id name group_name countStudent grade zoom meet user { name }
                      }
                    }
                """.trimIndent()
                val clsArr = postGraphql(clsQ, JSONObject().put("access_token", accessToken), accessToken)
                    .optJSONObject("data")?.optJSONArray("listGroupOfStudent") ?: JSONArray()
                val classes = buildList {
                    for (i in 0 until clsArr.length()) {
                        val c = clsArr.getJSONObject(i)
                        add(
                            OlmClassItem(
                                id = c.optString("_id"),
                                name = c.optString("name").ifBlank { c.optString("group_name") },
                                grade = c.optInt("grade"),
                                countStudent = c.optInt("countStudent"),
                                teacherName = c.optJSONObject("user")?.optString("name") ?: "-",
                                zoom = c.optString("zoom"),
                                meet = c.optString("meet")
                            )
                        )
                    }
                }

                val err = userResp.optJSONArray("errors")?.optJSONObject(0)?.optString("message")
                mainHandler.post { callback(user, stats, posts, classes, err) }
            } catch (e: Exception) {
                mainHandler.post { callback(null, emptyList(), emptyList(), emptyList(), e.message) }
            }
        }
    }
}
