package vn.olm.twin

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.view.WindowCompat

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContent {
            OlmCleanApp()
        }
    }
}

private enum class OlmTab(val label: String) {
    HOME("Tổng quan"),
    EXAMS("Bài tập"),
    CLASSES("Lớp học"),
    COURSES("Khóa học"),
    QA("Hỏi đáp"),
    PROFILE("Cá nhân")
}

private data class AndroidLessonTarget(
    val cateId: Long,
    val coursewareId: Long?,
    val title: String,
    val url: String
)

@Composable
private fun OlmCleanApp() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("olm_twin_prefs", Context.MODE_PRIVATE) }
    val isDark = isSystemInDarkTheme()
    val bgColor = if (isDark) Color(0xFF13161C) else Color(0xFFF6F7F7)
    val surfaceColor = if (isDark) Color(0xFF1E2128) else Color.White
    val surface2Color = if (isDark) Color(0xFF282C36) else Color(0xFFF0F2F5)
    val borderColor = if (isDark) Color(0xFF2C313C) else Color(0xFFE8EAEE)
    val textColor = if (isDark) Color(0xFFF3F5F8) else Color(0xFF21242C)
    val mutedColor = if (isDark) Color(0xFF9AA0AE) else Color(0xFF626569)

    var selectedTab by remember { mutableStateOf(OlmTab.HOME) }
    var selectedGrade by remember { mutableIntStateOf(8) }
    var selectedSubjectId by remember { mutableStateOf<Int?>(null) }

    var subjects by remember { mutableStateOf<List<OlmSubjectItem>>(emptyList()) }
    var courses by remember { mutableStateOf<List<OlmCourseItem>>(emptyList()) }
    var loadingPublic by remember { mutableStateOf(false) }
    var publicError by remember { mutableStateOf<String?>(null) }

    var accessToken by remember { mutableStateOf(prefs.getString("access_token", "") ?: "") }
    var user by remember { mutableStateOf<OlmUserInfo?>(null) }
    var assignedItems by remember { mutableStateOf<List<OlmAssignedItem>>(emptyList()) }
    var stats by remember { mutableStateOf<List<OlmStatItem>>(emptyList()) }
    var qaPosts by remember { mutableStateOf<List<OlmDiscussItem>>(emptyList()) }
    var classes by remember { mutableStateOf<List<OlmClassItem>>(emptyList()) }
    var authStatus by remember { mutableStateOf("") }
    var reloadNonce by remember { mutableIntStateOf(0) }

    var showLoginSheet by remember { mutableStateOf(false) }
    var showAccountWebLogin by remember { mutableStateOf(false) }
    var loginUsername by remember { mutableStateOf("") }
    var loginPassword by remember { mutableStateOf("") }
    var loginTargetUrl by remember { mutableStateOf("https://account.olm.vn") }
    var activeCourse by remember { mutableStateOf<OlmCourseItem?>(null) }
    var activeCategories by remember { mutableStateOf<List<OlmCategoryItem>>(emptyList()) }
    var loadingCourseDetail by remember { mutableStateOf(false) }
    var activeLesson by remember { mutableStateOf<AndroidLessonTarget?>(null) }

    LaunchedEffect(selectedGrade) {
        loadingPublic = true
        publicError = null
        OlmApi.fetchPublicCatalog(selectedGrade) { s, c, err ->
            subjects = s
            courses = c
            publicError = err
            loadingPublic = false
        }
    }

    LaunchedEffect(accessToken, reloadNonce) {
        if (accessToken.isNotBlank()) {
            OlmApi.fetchUserData(accessToken) { u, assigned, st, qa, cl, err ->
                user = u
                assignedItems = assigned
                stats = st
                qaPosts = qa
                classes = cl
                authStatus = err ?: if (u != null) "Đã kết nối: ${u.name.ifBlank { u.username }}" else "Đã kết nối OLM"
            }
        } else {
            user = null
            assignedItems = emptyList()
            stats = emptyList()
            qaPosts = emptyList()
            classes = emptyList()
            authStatus = ""
        }
    }

    val filteredCourses = remember(courses, selectedSubjectId) {
        if (selectedSubjectId == null) courses else courses.filter { it.subjectId == selectedSubjectId }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(bgColor)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(surfaceColor)
                .statusBarsPadding()
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Image(
                    painter = painterResource(R.drawable.olm_icon),
                    contentDescription = "OLM",
                    modifier = Modifier.size(28.dp)
                )
                BasicText("OLM", style = TextStyle(Color(0xFF5252FF), 18.sp, FontWeight.ExtraBold))
            }
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(10.dp))
                    .background(Color(0xFF5252FF))
                    .clickable { showLoginSheet = true }
                    .padding(horizontal = 12.dp, vertical = 7.dp)
            ) {
                BasicText(
                    if (accessToken.isNotBlank()) (user?.username?.ifBlank { "Tài khoản" } ?: "Tài khoản") else "Đăng nhập",
                    style = TextStyle(Color.White, 12.sp, FontWeight.Bold)
                )
            }
        }

        Box(Modifier.fillMaxWidth().height(1.dp).background(borderColor))

        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            contentPadding = PaddingValues(14.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            when (selectedTab) {
                OlmTab.HOME, OlmTab.COURSES -> {
                    item {
                        HeroBannerCard(
                            title = user?.name?.ifBlank { user?.username }?.let { "Chào $it!" }
                                ?: if (accessToken.isNotBlank()) "Chào mừng trở lại!" else "Chào mừng đến với OLM",
                            subtitle = user?.let {
                                "${it.stars} sao · ${it.totalScore} điểm · ${it.schoolTitle.ifBlank { "Học viên OLM" }}"
                            } ?: "Nền tảng học trực tuyến OLM"
                        )
                    }
                    item {
                        OlmCard(surfaceColor, borderColor) {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                BasicText(
                                    "Khối lớp: Lớp $selectedGrade",
                                    style = TextStyle(textColor, 14.sp, FontWeight.Bold)
                                )
                                Row(
                                    Modifier.horizontalScroll(rememberScrollState()),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    (1..12).forEach { g ->
                                        OlmChip(
                                            label = "Lớp $g",
                                            selected = selectedGrade == g,
                                            surface2 = surface2Color,
                                            borderColor = borderColor,
                                            textColor = textColor,
                                            onClick = {
                                                selectedGrade = g
                                                selectedSubjectId = null
                                            }
                                        )
                                    }
                                }
                                if (subjects.isNotEmpty()) {
                                    Row(
                                        Modifier.horizontalScroll(rememberScrollState()),
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        OlmChip(
                                            label = "Tất cả môn",
                                            selected = selectedSubjectId == null,
                                            surface2 = surface2Color,
                                            borderColor = borderColor,
                                            textColor = textColor,
                                            onClick = { selectedSubjectId = null }
                                        )
                                        subjects.forEach { s ->
                                            OlmChip(
                                                label = s.title,
                                                selected = selectedSubjectId == s.id,
                                                surface2 = surface2Color,
                                                borderColor = borderColor,
                                                textColor = textColor,
                                                onClick = { selectedSubjectId = s.id }
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (loadingPublic) {
                        item {
                            OlmCard(surfaceColor, borderColor) {
                                BasicText("Đang tải khóa học từ OLM...", style = TextStyle(mutedColor, 13.sp))
                            }
                        }
                    } else if (publicError != null) {
                        item {
                            OlmCard(surfaceColor, borderColor) {
                                BasicText("Lỗi mạng: $publicError", style = TextStyle(Color(0xFFE84D39), 13.sp))
                            }
                        }
                    } else {
                        items(filteredCourses) { course ->
                            OlmCard(
                                surfaceColor = surfaceColor,
                                borderColor = borderColor,
                                onClick = {
                                    activeCourse = course
                                    loadingCourseDetail = true
                                    OlmApi.fetchCourseDetail(course.id, accessToken) { cats, _ ->
                                        activeCategories = cats
                                        loadingCourseDetail = false
                                    }
                                }
                            ) {
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    BasicText(course.name, style = TextStyle(textColor, 14.5.sp, FontWeight.Bold))
                                    BasicText(
                                        "Lớp ${course.grade} · ${course.subjectTitle} · ${course.countCate} bài · ${course.totalContest} bài tập",
                                        style = TextStyle(mutedColor, 12.sp)
                                    )
                                }
                            }
                        }
                    }
                }

                OlmTab.EXAMS -> {
                    item {
                        OlmCard(surfaceColor, borderColor) {
                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                BasicText(
                                    "Bài tập được giao (${assignedItems.size})",
                                    style = TextStyle(textColor, 15.sp, FontWeight.Bold)
                                )
                                if (accessToken.isBlank()) {
                                    BasicText(
                                        "Đăng nhập tài khoản OLM để tải bài tập được giao và làm trực tiếp trong app.",
                                        style = TextStyle(mutedColor, 13.sp)
                                    )
                                }
                            }
                        }
                    }
                    items(assignedItems) { item ->
                        OlmCard(
                            surfaceColor = surfaceColor,
                            borderColor = borderColor,
                            onClick = {
                                activeLesson = AndroidLessonTarget(
                                    cateId = item.cateId,
                                    coursewareId = if (item.coursewareId > 0L) item.coursewareId else null,
                                    title = item.title,
                                    url = item.url
                                )
                            }
                        ) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    BasicText(
                                        item.title,
                                        Modifier.weight(1f),
                                        style = TextStyle(textColor, 14.sp, FontWeight.Bold)
                                    )
                                    BasicText(
                                        item.scoreLabel,
                                        style = TextStyle(
                                            if (item.isDone) Color(0xFF1FAB54) else Color(0xFF5252FF),
                                            12.sp,
                                            FontWeight.Bold
                                        )
                                    )
                                }
                                val meta = buildList {
                                    if (item.groupName.isNotBlank()) add(item.groupName)
                                    if (item.subjectTitle.isNotBlank()) add(item.subjectTitle)
                                    if (item.expiredFormatted.isNotBlank()) add("Hạn: ${item.expiredFormatted}")
                                }.joinToString(" · ")
                                if (meta.isNotBlank()) {
                                    BasicText(meta, style = TextStyle(mutedColor, 11.5.sp))
                                }
                            }
                        }
                    }
                    if (stats.isNotEmpty()) {
                        item {
                            OlmCard(surfaceColor, borderColor) {
                                BasicText(
                                    "Lịch sử làm bài gần đây (${stats.size})",
                                    style = TextStyle(textColor, 14.5.sp, FontWeight.Bold)
                                )
                            }
                        }
                        items(stats) { st ->
                            OlmCard(
                                surfaceColor = surfaceColor,
                                borderColor = borderColor,
                                onClick = {
                                    if (st.cateId > 0L) {
                                        activeLesson = AndroidLessonTarget(st.cateId, null, st.title, "")
                                    }
                                }
                            ) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Column(Modifier.weight(1f)) {
                                        BasicText(st.title, style = TextStyle(textColor, 13.5.sp, FontWeight.Bold))
                                        BasicText(
                                            "Lớp ${st.grade}${if (st.timeInit.isNotBlank()) " · ${st.timeInit}" else ""}",
                                            style = TextStyle(mutedColor, 11.5.sp)
                                        )
                                    }
                                    BasicText("${st.score10}đ", style = TextStyle(Color(0xFF1FAB54), 14.sp, FontWeight.Bold))
                                }
                            }
                        }
                    }
                }

                OlmTab.QA -> {
                    item {
                        OlmCard(surfaceColor, borderColor) {
                            BasicText(
                                if (accessToken.isBlank()) "Hỏi đáp OLM (Cần đăng nhập)" else "Hỏi đáp cộng đồng (${qaPosts.size})",
                                style = TextStyle(textColor, 15.sp, FontWeight.Bold)
                            )
                        }
                    }
                    items(qaPosts) { post ->
                        OlmCard(surfaceColor, borderColor) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                BasicText(
                                    "${post.author} · ${post.answers} trả lời · ${post.likes} thích",
                                    style = TextStyle(Color(0xFF5252FF), 12.sp, FontWeight.Bold)
                                )
                                if (post.title.isNotBlank()) {
                                    BasicText(post.title, style = TextStyle(textColor, 14.sp, FontWeight.Bold))
                                }
                                BasicText(post.content.take(280), style = TextStyle(textColor, 12.5.sp))
                            }
                        }
                    }
                }

                OlmTab.CLASSES -> {
                    item {
                        OlmCard(surfaceColor, borderColor) {
                            BasicText(
                                if (accessToken.isBlank()) "Lớp học của tôi (Cần đăng nhập)" else "Lớp học (${classes.size})",
                                style = TextStyle(textColor, 15.sp, FontWeight.Bold)
                            )
                        }
                    }
                    items(classes) { cls ->
                        OlmCard(surfaceColor, borderColor) {
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                BasicText(cls.name, style = TextStyle(textColor, 14.5.sp, FontWeight.Bold))
                                BasicText(
                                    "Khối ${cls.grade} · ${cls.countStudent} HS · GV: ${cls.teacherName}",
                                    style = TextStyle(mutedColor, 12.sp)
                                )
                            }
                        }
                    }
                }

                OlmTab.PROFILE -> {
                    item {
                        OlmCard(surfaceColor, borderColor) {
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                BasicText(
                                    user?.name?.ifBlank { user?.username }
                                        ?: if (accessToken.isNotBlank()) "Thành viên OLM" else "Chế độ khách",
                                    style = TextStyle(textColor, 16.sp, FontWeight.Bold)
                                )
                                BasicText(
                                    user?.let {
                                        val handle = it.username.ifBlank { "OLM" }
                                        "@$handle · ${it.stars} sao"
                                    } ?: if (accessToken.isNotBlank()) "Đã kết nối OLM" else "Chưa đăng nhập tài khoản OLM",
                                    style = TextStyle(mutedColor, 13.sp)
                                )
                                if (authStatus.isNotBlank()) {
                                    BasicText(authStatus, style = TextStyle(Color(0xFF5252FF), 12.sp))
                                }
                                OlmPrimaryButton(
                                    label = if (accessToken.isBlank()) "Đăng nhập OLM" else "Đổi tài khoản / Đăng xuất"
                                ) { showLoginSheet = true }
                            }
                        }
                    }
                }
            }
        }

        Box(Modifier.fillMaxWidth().height(1.dp).background(borderColor))
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(surfaceColor)
                .navigationBarsPadding()
                .padding(horizontal = 4.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            OlmTab.entries.forEach { tabItem ->
                val isSelected = selectedTab == tabItem
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(10.dp))
                        .clickable { selectedTab = tabItem }
                        .padding(vertical = 8.dp),
                    contentAlignment = Alignment.Center
                ) {
                    BasicText(
                        text = tabItem.label,
                        style = TextStyle(
                            color = if (isSelected) Color(0xFF5252FF) else mutedColor,
                            fontSize = 10.5.sp,
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                        )
                    )
                }
            }
        }
    }

    // Course Chapters Modal -> tapping any lesson opens In-App Quiz/Lesson Player
    if (activeCourse != null) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.5f))
                .clickable { activeCourse = null }
                .padding(16.dp),
            contentAlignment = Alignment.Center
        ) {
            OlmCard(surfaceColor, borderColor) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clickable(enabled = false) {}
                        .padding(4.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        BasicText(
                            activeCourse!!.name,
                            Modifier.weight(1f),
                            style = TextStyle(textColor, 15.sp, FontWeight.Bold)
                        )
                        BasicText(
                            "Đóng",
                            Modifier.clickable { activeCourse = null },
                            style = TextStyle(Color(0xFF5252FF), 13.sp, FontWeight.Bold)
                        )
                    }
                    if (loadingCourseDetail) {
                        BasicText("Đang tải mục lục bài học...", style = TextStyle(mutedColor, 13.sp))
                    } else {
                        LazyColumn(Modifier.height(340.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(activeCategories) { cat ->
                                Column(Modifier.padding(vertical = 4.dp)) {
                                    BasicText(
                                        cat.title,
                                        modifier = Modifier.clickable {
                                            activeCourse = null
                                            activeLesson = AndroidLessonTarget(cat.id, null, cat.title, "")
                                        },
                                        style = TextStyle(textColor, 13.5.sp, FontWeight.Bold)
                                    )
                                    cat.children.forEach { ch ->
                                        BasicText(
                                            "  • ${ch.title}",
                                            Modifier
                                                .fillMaxWidth()
                                                .clickable {
                                                    activeCourse = null
                                                    activeLesson = AndroidLessonTarget(ch.id, null, ch.title, "")
                                                }
                                                .padding(vertical = 5.dp),
                                            style = TextStyle(Color(0xFF5252FF), 12.5.sp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    // In-App Quiz & Lesson Player Dialog
    if (activeLesson != null) {
        AndroidLessonDialog(
            target = activeLesson!!,
            accessToken = accessToken,
            surfaceColor = surfaceColor,
            surface2Color = surface2Color,
            borderColor = borderColor,
            textColor = textColor,
            mutedColor = mutedColor,
            onSubmitted = { reloadNonce++ },
            onDismiss = { activeLesson = null }
        )
    }

    // Login Sheet
    if (showLoginSheet) {
        var tokenDraft by remember { mutableStateOf(accessToken) }
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.5f))
                .clickable { showLoginSheet = false }
                .padding(18.dp),
            contentAlignment = Alignment.Center
        ) {
            OlmCard(surfaceColor, borderColor) {
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clickable(enabled = false) {},
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    BasicText("Đăng nhập OLM", style = TextStyle(textColor, 16.sp, FontWeight.Bold))
                    BasicText(
                        "Nhập tài khoản OLM hoặc chọn CSDL ngành:",
                        style = TextStyle(mutedColor, 12.sp)
                    )
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(surface2Color)
                            .border(1.dp, borderColor, RoundedCornerShape(10.dp))
                            .padding(10.dp)
                    ) {
                        if (loginUsername.isEmpty()) {
                            BasicText("Tên đăng nhập hoặc email", style = TextStyle(mutedColor, 13.sp))
                        }
                        BasicTextField(
                            value = loginUsername,
                            onValueChange = { loginUsername = it },
                            textStyle = TextStyle(textColor, 13.sp),
                            cursorBrush = SolidColor(Color(0xFF5252FF)),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(surface2Color)
                            .border(1.dp, borderColor, RoundedCornerShape(10.dp))
                            .padding(10.dp)
                    ) {
                        if (loginPassword.isEmpty()) {
                            BasicText("Mật khẩu", style = TextStyle(mutedColor, 13.sp))
                        }
                        BasicTextField(
                            value = loginPassword,
                            onValueChange = { loginPassword = it },
                            visualTransformation = PasswordVisualTransformation(),
                            textStyle = TextStyle(textColor, 13.sp),
                            cursorBrush = SolidColor(Color(0xFF5252FF)),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OlmPrimaryButton("Đăng nhập") {
                            loginTargetUrl = "https://account.olm.vn"
                            showAccountWebLogin = true
                        }
                        OlmPrimaryButton("CSDL ngành") {
                            loginTargetUrl = "https://account.olm.vn/sso"
                            showAccountWebLogin = true
                        }
                    }
                    BasicText("Hoặc dán access_token:", style = TextStyle(mutedColor, 11.5.sp))
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(surface2Color)
                            .border(1.dp, borderColor, RoundedCornerShape(10.dp))
                            .padding(10.dp)
                    ) {
                        BasicTextField(
                            value = tokenDraft,
                            onValueChange = { tokenDraft = it },
                            textStyle = TextStyle(textColor, 12.sp),
                            cursorBrush = SolidColor(Color(0xFF5252FF)),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OlmPrimaryButton("Lưu Token") {
                            accessToken = tokenDraft.trim()
                            prefs.edit().putString("access_token", accessToken).apply()
                            showLoginSheet = false
                        }
                        Spacer(Modifier.width(4.dp))
                        OlmPrimaryButton("Đóng") {
                            showLoginSheet = false
                        }
                    }
                }
            }
        }
    }

    if (showAccountWebLogin) {
        AccountLoginDialog(
            startUrl = loginTargetUrl,
            prefillUsername = loginUsername,
            prefillPassword = loginPassword,
            onTokenCaptured = { captured ->
                accessToken = captured
                prefs.edit().putString("access_token", captured).apply()
                showAccountWebLogin = false
                showLoginSheet = false
            },
            onDismiss = { showAccountWebLogin = false }
        )
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun AndroidLessonDialog(
    target: AndroidLessonTarget,
    accessToken: String,
    surfaceColor: Color,
    surface2Color: Color,
    borderColor: Color,
    textColor: Color,
    mutedColor: Color,
    onSubmitted: () -> Unit,
    onDismiss: () -> Unit
) {
    var detail by remember { mutableStateOf<OlmLessonDetail?>(null) }
    var loading by remember { mutableStateOf(true) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var interactiveMode by remember { mutableStateOf(false) }
    val selectedOpts = remember { mutableStateMapOf<Long, Int>() }
    var submitStatus by remember { mutableStateOf("") }

    LaunchedEffect(target.cateId) {
        loading = true
        errorMsg = null
        OlmApi.fetchLessonDetail(target.cateId, target.coursewareId, accessToken) { d, err ->
            detail = d
            errorMsg = err
            loading = false
            if (d != null && d.questions.isEmpty() && d.contentText.isBlank() && target.url.isNotBlank()) {
                interactiveMode = true
            }
        }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(surfaceColor)
                .statusBarsPadding()
                .navigationBarsPadding()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF5252FF))
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                BasicText(
                    detail?.title?.ifBlank { target.title } ?: target.title,
                    Modifier.weight(1f),
                    style = TextStyle(Color.White, 14.sp, FontWeight.Bold)
                )
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    BasicText(
                        if (interactiveMode) "Trắc nghiệm" else "Trình làm bài",
                        Modifier.clickable { interactiveMode = !interactiveMode },
                        style = TextStyle(Color.White, 12.5.sp, FontWeight.SemiBold)
                    )
                    BasicText(
                        "Đóng",
                        Modifier.clickable { onDismiss() },
                        style = TextStyle(Color.White, 13.sp, FontWeight.Bold)
                    )
                }
            }

            if (interactiveMode) {
                val loadUrl = target.url.ifBlank {
                    "https://beta.olm.vn/webview?id=${target.cateId}&access_token=${Uri.encode(accessToken)}"
                }
                AndroidView(
                    modifier = Modifier.fillMaxSize(),
                    factory = { ctx ->
                        WebView(ctx).apply {
                            settings.javaScriptEnabled = true
                            settings.domStorageEnabled = true
                            webViewClient = WebViewClient()
                            loadUrl(loadUrl)
                        }
                    }
                )
            } else {
                LazyColumn(
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    contentPadding = PaddingValues(14.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    if (loading) {
                        item { BasicText("Đang tải câu hỏi từ OLM...", style = TextStyle(mutedColor, 13.sp)) }
                    }
                    if (!errorMsg.isNullOrBlank()) {
                        item { BasicText(errorMsg!!, style = TextStyle(Color(0xFFE84D39), 13.sp)) }
                    }
                    detail?.let { d ->
                        if (d.contentText.isNotBlank()) {
                            item {
                                OlmCard(surface2Color, borderColor) {
                                    BasicText(d.contentText, style = TextStyle(textColor, 13.sp))
                                }
                            }
                        }
                        items(d.questions.withIndex().toList()) { (idx, q) ->
                            OlmCard(surfaceColor, borderColor) {
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    BasicText("Câu ${idx + 1}", style = TextStyle(Color(0xFF5252FF), 12.sp, FontWeight.Bold))
                                    BasicText(q.titleText, style = TextStyle(textColor, 13.5.sp))
                                    q.options.forEachIndexed { oIdx, opt ->
                                        val picked = selectedOpts[q.id] == oIdx
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .clip(RoundedCornerShape(10.dp))
                                                .background(if (picked) Color(0xFF5252FF).copy(alpha = 0.14f) else surface2Color)
                                                .border(
                                                    1.dp,
                                                    if (picked) Color(0xFF5252FF) else borderColor,
                                                    RoundedCornerShape(10.dp)
                                                )
                                                .clickable { selectedOpts[q.id] = oIdx }
                                                .padding(10.dp),
                                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                                        ) {
                                            BasicText(opt.label, style = TextStyle(Color(0xFF5252FF), 13.sp, FontWeight.Bold))
                                            BasicText(opt.text, style = TextStyle(textColor, 13.sp))
                                        }
                                    }
                                }
                            }
                        }
                        if (d.questions.isNotEmpty()) {
                            item {
                                OlmPrimaryButton("Nộp bài lên OLM") {
                                    var correct = 0
                                    var wrong = 0
                                    for (q in d.questions) {
                                        val picked = selectedOpts[q.id]
                                        val hasKey = q.options.any { it.isCorrect }
                                        if (picked != null) {
                                            if (!hasKey || q.options.getOrNull(picked)?.isCorrect == true) correct++ else wrong++
                                        }
                                    }
                                    val total = d.questions.size.coerceAtLeast(1)
                                    val score10 = ((correct.toDouble() / total) * 10.0)
                                    OlmApi.submitStatistic(
                                        d.id,
                                        target.coursewareId,
                                        correct,
                                        wrong,
                                        score10,
                                        60,
                                        accessToken
                                    ) { ok, msg ->
                                        submitStatus = msg
                                        if (ok) onSubmitted()
                                    }
                                }
                                if (submitStatus.isNotBlank()) {
                                    BasicText(
                                        submitStatus,
                                        Modifier.padding(top = 8.dp),
                                        style = TextStyle(Color(0xFF1FAB54), 13.sp, FontWeight.Bold)
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun AccountLoginDialog(
    startUrl: String,
    prefillUsername: String,
    prefillPassword: String,
    onTokenCaptured: (String) -> Unit,
    onDismiss: () -> Unit
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Color.White)
                .statusBarsPadding()
                .navigationBarsPadding()
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF5252FF))
                    .padding(horizontal = 14.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                BasicText("Đăng nhập OLM", style = TextStyle(Color.White, 15.sp, FontWeight.Bold))
                BasicText("Đóng", modifier = Modifier.clickable { onDismiss() }, style = TextStyle(Color.White, 13.sp, FontWeight.Bold))
            }
            AndroidView(
                modifier = Modifier.fillMaxSize(),
                factory = { ctx ->
                    val cookieMgr = CookieManager.getInstance()
                    cookieMgr.setAcceptCookie(true)
                    WebView(ctx).apply {
                        cookieMgr.setAcceptThirdPartyCookies(this, true)
                        settings.javaScriptEnabled = true
                        settings.domStorageEnabled = true
                        webViewClient = object : WebViewClient() {
                            private fun tryExtractToken(view: WebView, urlStr: String): Boolean {
                                val uri = Uri.parse(urlStr)
                                val qTok = uri.getQueryParameter("access_token")
                                    ?: uri.getQueryParameter("token")
                                if (!qTok.isNullOrBlank() && qTok.length > 10) {
                                    onTokenCaptured(qTok)
                                    return true
                                }
                                val cookieStr = cookieMgr.getCookie(urlStr) ?: ""
                                for (part in cookieStr.split(";")) {
                                    val kv = part.trim().split("=", limit = 2)
                                    if (kv.size == 2 && (kv[0] == "access_token" || kv[0] == "token" || kv[0] == "olm_token")) {
                                        val v = Uri.decode(kv[1]).trim()
                                        if (v.length > 10) {
                                            onTokenCaptured(v)
                                            return true
                                        }
                                    }
                                }
                                view.evaluateJavascript(
                                    "(function(){try{return localStorage.getItem('access_token')||localStorage.getItem('token')||'';}catch(e){return '';}})()"
                                ) { res ->
                                    val clean = res?.trim('"')?.trim() ?: ""
                                    if (clean.length > 10 && clean != "null") {
                                        onTokenCaptured(clean)
                                    }
                                }
                                return false
                            }

                            override fun shouldOverrideUrlLoading(
                                view: WebView,
                                request: WebResourceRequest
                            ): Boolean {
                                val urlStr = request.url.toString()
                                if (urlStr.startsWith("olmapp://") || urlStr.startsWith("vn.olm.olmapp://")) {
                                    tryExtractToken(view, urlStr)
                                    return true
                                }
                                return false
                            }

                            override fun onPageFinished(view: WebView, url: String) {
                                if (prefillUsername.isNotBlank() || prefillPassword.isNotBlank()) {
                                    val uEsc = org.json.JSONObject.quote(prefillUsername)
                                    val pEsc = org.json.JSONObject.quote(prefillPassword)
                                    view.evaluateJavascript(
                                        """
                                        (function(){
                                          var u=document.querySelector('input[name="username"],input[type="text"],input[type="email"]');
                                          var p=document.querySelector('input[type="password"]');
                                          if(u && !u.value && $uEsc){u.value=$uEsc;u.dispatchEvent(new Event('input',{bubbles:true}));}
                                          if(p && !p.value && $pEsc){p.value=$pEsc;p.dispatchEvent(new Event('input',{bubbles:true}));}
                                        })();
                                        """.trimIndent(),
                                        null
                                    )
                                }
                                tryExtractToken(view, url)
                            }
                        }
                        loadUrl(startUrl)
                    }
                }
            )
        }
    }
}

@Composable
private fun HeroBannerCard(title: String, subtitle: String) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(
                Brush.linearGradient(listOf(Color(0xFF5252FF), Color(0xFF685BFF), Color(0xFFFC6803)))
            )
            .padding(16.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            BasicText(title, style = TextStyle(Color.White, 17.sp, FontWeight.Bold))
            BasicText(subtitle, style = TextStyle(Color.White.copy(alpha = 0.92f), 12.5.sp))
        }
    }
}

@Composable
private fun OlmCard(
    surfaceColor: Color,
    borderColor: Color,
    onClick: (() -> Unit)? = null,
    content: @Composable () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(surfaceColor)
            .border(1.dp, borderColor, RoundedCornerShape(14.dp))
            .then(if (onClick != null) Modifier.clickable { onClick() } else Modifier)
            .padding(14.dp)
    ) {
        content()
    }
}

@Composable
private fun OlmChip(
    label: String,
    selected: Boolean,
    surface2: Color,
    borderColor: Color,
    textColor: Color,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .clip(CircleShape)
            .background(if (selected) Color(0xFF5252FF) else surface2)
            .border(1.dp, if (selected) Color(0xFF5252FF) else borderColor, CircleShape)
            .clickable { onClick() }
            .padding(horizontal = 12.dp, vertical = 7.dp)
    ) {
        BasicText(
            label,
            style = TextStyle(
                color = if (selected) Color.White else textColor,
                fontSize = 12.sp,
                fontWeight = FontWeight.SemiBold
            )
        )
    }
}

@Composable
private fun OlmPrimaryButton(label: String, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .background(Color(0xFF5252FF))
            .clickable { onClick() }
            .padding(horizontal = 14.dp, vertical = 9.dp)
    ) {
        BasicText(label, style = TextStyle(Color.White, 13.sp, FontWeight.Bold))
    }
}
