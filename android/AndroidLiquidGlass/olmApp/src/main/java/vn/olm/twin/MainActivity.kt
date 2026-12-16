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
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.view.WindowCompat
import com.kyant.backdrop.Backdrop
import com.kyant.backdrop.backdrops.layerBackdrop
import com.kyant.backdrop.backdrops.rememberLayerBackdrop
import com.kyant.backdrop.drawBackdrop
import com.kyant.backdrop.effects.blur
import com.kyant.backdrop.effects.lens
import com.kyant.backdrop.effects.vibrancy
import com.kyant.backdrop.highlight.Highlight
import com.kyant.backdrop.shadow.InnerShadow
import com.kyant.backdrop.shadow.Shadow
import com.kyant.shapes.Capsule
import com.kyant.shapes.RoundedRectangle

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        setContent {
            OlmNativeLiquidApp()
        }
    }
}

private enum class OlmTab(val label: String) {
    HOME("Trang chủ"),
    COURSES("Khóa học"),
    EXAMS("Bài tập"),
    QA("Hỏi đáp"),
    CLASSES("Lớp học"),
    PROFILE("Cá nhân")
}

@Composable
private fun OlmNativeLiquidApp() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("olm_twin_prefs", Context.MODE_PRIVATE) }
    val isDark = isSystemInDarkTheme()
    val textColor = if (isDark) Color(0xFFF5F7FF) else Color(0xFF1B1F2A)
    val mutedColor = if (isDark) Color(0xFFA6AEC2) else Color(0xFF575D6B)
    val glassSurface = if (isDark) Color(0xFF1B2030).copy(alpha = 0.52f) else Color.White.copy(alpha = 0.48f)

    var selectedTab by remember { mutableStateOf(OlmTab.HOME) }
    var selectedGrade by remember { mutableIntStateOf(8) }
    var selectedSubjectId by remember { mutableStateOf<Int?>(null) }

    var subjects by remember { mutableStateOf<List<OlmSubjectItem>>(emptyList()) }
    var courses by remember { mutableStateOf<List<OlmCourseItem>>(emptyList()) }
    var loadingPublic by remember { mutableStateOf(false) }
    var publicError by remember { mutableStateOf<String?>(null) }

    var accessToken by remember { mutableStateOf(prefs.getString("access_token", "") ?: "") }
    var user by remember { mutableStateOf<OlmUserInfo?>(null) }
    var stats by remember { mutableStateOf<List<OlmStatItem>>(emptyList()) }
    var qaPosts by remember { mutableStateOf<List<OlmDiscussItem>>(emptyList()) }
    var classes by remember { mutableStateOf<List<OlmClassItem>>(emptyList()) }
    var authStatus by remember { mutableStateOf("") }

    var showLoginSheet by remember { mutableStateOf(false) }
    var showAccountWebLogin by remember { mutableStateOf(false) }
    var activeCourse by remember { mutableStateOf<OlmCourseItem?>(null) }
    var activeCategories by remember { mutableStateOf<List<OlmCategoryItem>>(emptyList()) }
    var loadingCourseDetail by remember { mutableStateOf(false) }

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

    LaunchedEffect(accessToken) {
        if (accessToken.isNotBlank()) {
            OlmApi.fetchUserData(accessToken) { u, st, qa, cl, err ->
                user = u
                stats = st
                qaPosts = qa
                classes = cl
                authStatus = err ?: if (u != null) "Đã kết nối: ${u.name}" else ""
            }
        } else {
            user = null
            stats = emptyList()
            qaPosts = emptyList()
            classes = emptyList()
        }
    }

    val filteredCourses = remember(courses, selectedSubjectId) {
        if (selectedSubjectId == null) courses else courses.filter { it.subjectId == selectedSubjectId }
    }

    val bgBackdrop = rememberLayerBackdrop()
    val contentBackdrop = rememberLayerBackdrop()

    Box(modifier = Modifier.fillMaxSize()) {
        // Content layer captured for top/bottom floating chrome
        Box(
            modifier = Modifier
                .layerBackdrop(contentBackdrop)
                .fillMaxSize()
        ) {
            // Leaf background gradient captured ONLY for cards/chips inside LazyColumn (no recursion)
            Box(
                modifier = Modifier
                    .layerBackdrop(bgBackdrop)
                    .fillMaxSize()
                    .background(
                        Brush.verticalGradient(
                            if (isDark) listOf(Color(0xFF0E1222), Color(0xFF1A1E3A), Color(0xFF101420))
                            else listOf(Color(0xFFE7ECFF), Color(0xFFF5F3FF), Color(0xFFFFEFE6))
                        )
                    )
            )

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(
                    top = 96.dp,
                    bottom = 112.dp,
                    start = 14.dp,
                    end = 14.dp
                ),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                when (selectedTab) {
                    OlmTab.HOME, OlmTab.COURSES -> {
                        item {
                            HeroBannerCard(
                                title = user?.name?.let { "Chào $it!" } ?: "OLM 2.0.0 Native",
                                subtitle = user?.let {
                                    "${it.stars} sao · ${it.totalScore} điểm · ${it.schoolTitle.ifBlank { "Học viên OLM" }}"
                                } ?: "Kết nối trực tiếp beta.olm.vn/graphql"
                            )
                        }
                        item {
                            GlassCard(bgBackdrop, glassSurface) {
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
                                            GlassChip(
                                                label = "Lớp $g",
                                                selected = selectedGrade == g,
                                                backdrop = bgBackdrop,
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
                                            GlassChip(
                                                label = "Tất cả môn",
                                                selected = selectedSubjectId == null,
                                                backdrop = bgBackdrop,
                                                textColor = textColor,
                                                onClick = { selectedSubjectId = null }
                                            )
                                            subjects.forEach { s ->
                                                GlassChip(
                                                    label = s.title,
                                                    selected = selectedSubjectId == s.id,
                                                    backdrop = bgBackdrop,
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
                                GlassCard(bgBackdrop, glassSurface) {
                                    BasicText("Đang tải khóa học từ OLM...", style = TextStyle(mutedColor, 13.sp))
                                }
                            }
                        } else if (publicError != null) {
                            item {
                                GlassCard(bgBackdrop, glassSurface) {
                                    BasicText("Lỗi mạng: $publicError", style = TextStyle(Color(0xFFE84D39), 13.sp))
                                }
                            }
                        } else {
                            items(filteredCourses) { course ->
                                GlassCard(
                                    backdrop = bgBackdrop,
                                    surfaceColor = glassSurface,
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
                                        BasicText(
                                            course.name,
                                            style = TextStyle(textColor, 14.5.sp, FontWeight.Bold)
                                        )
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
                            GlassCard(bgBackdrop, glassSurface) {
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    BasicText("Bài tập & Thống kê", style = TextStyle(textColor, 15.sp, FontWeight.Bold))
                                    if (accessToken.isBlank()) {
                                        BasicText(
                                            "Đăng nhập bằng access_token OLM để tải bài tập đã làm.",
                                            style = TextStyle(mutedColor, 13.sp)
                                        )
                                    }
                                }
                            }
                        }
                        items(stats) { st ->
                            GlassCard(bgBackdrop, glassSurface) {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Column(Modifier.weight(1f)) {
                                        BasicText(st.title, style = TextStyle(textColor, 13.5.sp, FontWeight.Bold))
                                        BasicText("Lớp ${st.grade} · ${st.timeInit}", style = TextStyle(mutedColor, 11.5.sp))
                                    }
                                    BasicText("${st.score10}đ", style = TextStyle(Color(0xFF1FAB54), 14.sp, FontWeight.Bold))
                                }
                            }
                        }
                    }

                    OlmTab.QA -> {
                        item {
                            GlassCard(bgBackdrop, glassSurface) {
                                BasicText(
                                    if (accessToken.isBlank()) "Hỏi đáp OLM (Cần đăng nhập access_token)" else "Hỏi đáp cộng đồng (${qaPosts.size})",
                                    style = TextStyle(textColor, 15.sp, FontWeight.Bold)
                                )
                            }
                        }
                        items(qaPosts) { post ->
                            GlassCard(bgBackdrop, glassSurface) {
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    BasicText(
                                        "${post.author} · ${post.answers} trả lời · ${post.likes} thích",
                                        style = TextStyle(Color(0xFF5252FF), 12.sp, FontWeight.Bold)
                                    )
                                    if (post.title.isNotBlank()) {
                                        BasicText(post.title, style = TextStyle(textColor, 14.sp, FontWeight.Bold))
                                    }
                                    BasicText(post.content.take(240), style = TextStyle(textColor, 12.5.sp))
                                }
                            }
                        }
                    }

                    OlmTab.CLASSES -> {
                        item {
                            GlassCard(bgBackdrop, glassSurface) {
                                BasicText(
                                    if (accessToken.isBlank()) "Lớp học của tôi (Cần đăng nhập access_token)" else "Lớp học (${classes.size})",
                                    style = TextStyle(textColor, 15.sp, FontWeight.Bold)
                                )
                            }
                        }
                        items(classes) { cls ->
                            GlassCard(bgBackdrop, glassSurface) {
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
                            GlassCard(bgBackdrop, glassSurface) {
                                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    BasicText(
                                        user?.name ?: "Chế độ khách",
                                        style = TextStyle(textColor, 16.sp, FontWeight.Bold)
                                    )
                                    BasicText(
                                        user?.let { "@${it.username} · ${it.stars} sao" }
                                            ?: "Chưa đăng nhập tài khoản OLM",
                                        style = TextStyle(mutedColor, 13.sp)
                                    )
                                    if (authStatus.isNotBlank()) {
                                        BasicText(authStatus, style = TextStyle(Color(0xFF5252FF), 12.sp))
                                    }
                                    LiquidGlassButton(
                                        label = if (accessToken.isBlank()) "Đăng nhập OLM" else "Đổi / Xóa token",
                                        backdrop = bgBackdrop,
                                        onClick = { showLoginSheet = true }
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Top Liquid Glass App Bar (refracts contentBackdrop cleanly as sibling)
        Row(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .statusBarsPadding()
                .padding(horizontal = 14.dp, vertical = 8.dp)
                .fillMaxWidth()
                .drawBackdrop(
                    backdrop = contentBackdrop,
                    shape = { Capsule() },
                    effects = {
                        vibrancy()
                        blur(10f.dp.toPx())
                        lens(12f.dp.toPx(), 20f.dp.toPx())
                    },
                    highlight = { Highlight.Default },
                    shadow = { Shadow(alpha = 0.16f) },
                    onDrawSurface = { drawRect(glassSurface) }
                )
                .padding(horizontal = 16.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Image(
                    painter = painterResource(R.drawable.olm_icon),
                    contentDescription = "OLM",
                    modifier = Modifier.size(26.dp)
                )
                BasicText("OLM 2.0", style = TextStyle(textColor, 15.sp, FontWeight.Bold))
            }
            Box(
                modifier = Modifier
                    .drawBackdrop(
                        backdrop = contentBackdrop,
                        shape = { Capsule() },
                        effects = { vibrancy(); blur(4f.dp.toPx()) },
                        onDrawSurface = { drawRect(Color(0xFF5252FF).copy(alpha = 0.85f)) }
                    )
                    .clickable { showLoginSheet = true }
                    .padding(horizontal = 12.dp, vertical = 6.dp)
            ) {
                BasicText(
                    if (user != null) user!!.username else "Đăng nhập",
                    style = TextStyle(Color.White, 12.sp, FontWeight.Bold)
                )
            }
        }

        // Bottom Liquid Glass Dock (Kyant0/AndroidLiquidGlass, refracts contentBackdrop cleanly)
        Row(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .navigationBarsPadding()
                .padding(horizontal = 12.dp, vertical = 10.dp)
                .fillMaxWidth()
                .drawBackdrop(
                    backdrop = contentBackdrop,
                    shape = { Capsule() },
                    effects = {
                        vibrancy()
                        blur(12f.dp.toPx())
                        lens(16f.dp.toPx(), 24f.dp.toPx())
                    },
                    highlight = { Highlight.Default },
                    shadow = { Shadow(alpha = 0.2f) },
                    innerShadow = { InnerShadow(radius = 6f.dp, alpha = 0.2f) },
                    onDrawSurface = { drawRect(glassSurface) }
                )
                .padding(horizontal = 6.dp, vertical = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            OlmTab.entries.forEach { tabItem ->
                val isSelected = selectedTab == tabItem
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .then(
                            if (isSelected) {
                                Modifier.drawBackdrop(
                                    backdrop = contentBackdrop,
                                    shape = { Capsule() },
                                    effects = { lens(8f.dp.toPx(), 14f.dp.toPx(), chromaticAberration = true) },
                                    highlight = { Highlight.Default },
                                    onDrawSurface = { drawRect(Color(0xFF5252FF).copy(alpha = 0.22f)) }
                                )
                            } else Modifier
                        )
                        .clickable { selectedTab = tabItem }
                        .padding(vertical = 8.dp),
                    contentAlignment = Alignment.Center
                ) {
                    BasicText(
                        text = tabItem.label,
                        style = TextStyle(
                            color = if (isSelected) Color(0xFF5252FF) else mutedColor,
                            fontSize = 10.sp,
                            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium
                        )
                    )
                }
            }
        }

        // Course Detail Overlay
        if (activeCourse != null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.45f))
                    .clickable { activeCourse = null }
                    .padding(16.dp),
                contentAlignment = Alignment.Center
            ) {
                GlassCard(contentBackdrop, if (isDark) Color(0xFF1D2234).copy(0.88f) else Color.White.copy(0.86f)) {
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
                            LazyColumn(Modifier.height(320.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                items(activeCategories) { cat ->
                                    Column(Modifier.padding(vertical = 4.dp)) {
                                        BasicText(cat.title, style = TextStyle(textColor, 13.5.sp, FontWeight.Bold))
                                        cat.children.forEach { ch ->
                                            BasicText(
                                                "  • ${ch.title}",
                                                Modifier.padding(top = 3.dp),
                                                style = TextStyle(mutedColor, 12.sp)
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

        // Login Sheet
        if (showLoginSheet) {
            var tokenDraft by remember { mutableStateOf(accessToken) }
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.45f))
                    .clickable { showLoginSheet = false }
                    .padding(18.dp),
                contentAlignment = Alignment.Center
            ) {
                GlassCard(contentBackdrop, if (isDark) Color(0xFF1D2234).copy(0.9f) else Color.White.copy(0.9f)) {
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .clickable(enabled = false) {},
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        BasicText("Đăng nhập OLM", style = TextStyle(textColor, 16.sp, FontWeight.Bold))
                        BasicText(
                            "Đăng nhập bằng Tài khoản / Mật khẩu OLM hoặc dán access_token:",
                            style = TextStyle(mutedColor, 12.sp)
                        )
                        LiquidGlassButton("Đăng nhập Tài khoản / Mật khẩu", contentBackdrop) {
                            showAccountWebLogin = true
                        }
                        LiquidGlassButton("Mở account.olm.vn trên trình duyệt", contentBackdrop) {
                            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://account.olm.vn")))
                        }
                        Box(
                            Modifier
                                .fillMaxWidth()
                                .background(mutedColor.copy(alpha = 0.14f))
                                .padding(10.dp)
                        ) {
                            BasicTextField(
                                value = tokenDraft,
                                onValueChange = { tokenDraft = it },
                                textStyle = TextStyle(textColor, 13.sp),
                                cursorBrush = SolidColor(Color(0xFF5252FF)),
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            LiquidGlassButton("Lưu & Kết nối", contentBackdrop) {
                                accessToken = tokenDraft.trim()
                                prefs.edit().putString("access_token", accessToken).apply()
                                showLoginSheet = false
                            }
                            Spacer(Modifier.width(4.dp))
                            LiquidGlassButton("Đóng", contentBackdrop) {
                                showLoginSheet = false
                            }
                        }
                    }
                }
            }
        }

        if (showAccountWebLogin) {
            AccountLoginDialog(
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
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun AccountLoginDialog(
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
                BasicText(
                    "Đăng nhập OLM (account.olm.vn)",
                    style = TextStyle(Color.White, 15.sp, FontWeight.Bold)
                )
                BasicText(
                    "Đóng",
                    modifier = Modifier.clickable { onDismiss() },
                    style = TextStyle(Color.White, 13.sp, FontWeight.Bold)
                )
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
                                tryExtractToken(view, url)
                            }
                        }
                        loadUrl("https://account.olm.vn")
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
            .background(
                Brush.linearGradient(listOf(Color(0xFF5252FF), Color(0xFF7B6BFF), Color(0xFFFC6803))),
                shape = RoundedRectangle(24f.dp)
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
private fun GlassCard(
    backdrop: Backdrop,
    surfaceColor: Color,
    onClick: (() -> Unit)? = null,
    content: @Composable () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .drawBackdrop(
                backdrop = backdrop,
                shape = { RoundedRectangle(22f.dp) },
                effects = {
                    vibrancy()
                    blur(10f.dp.toPx())
                    lens(10f.dp.toPx(), 16f.dp.toPx())
                },
                highlight = { Highlight.Default },
                shadow = { Shadow(alpha = 0.12f) },
                onDrawSurface = { drawRect(surfaceColor) }
            )
            .then(if (onClick != null) Modifier.clickable { onClick() } else Modifier)
            .padding(14.dp)
    ) {
        content()
    }
}

@Composable
private fun GlassChip(
    label: String,
    selected: Boolean,
    backdrop: Backdrop,
    textColor: Color,
    onClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .drawBackdrop(
                backdrop = backdrop,
                shape = { Capsule() },
                effects = {
                    vibrancy()
                    blur(6f.dp.toPx())
                },
                highlight = { Highlight.Default },
                onDrawSurface = {
                    drawRect(
                        if (selected) Color(0xFF5252FF).copy(alpha = 0.85f)
                        else Color.White.copy(alpha = 0.25f)
                    )
                }
            )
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
private fun LiquidGlassButton(label: String, backdrop: Backdrop, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .drawBackdrop(
                backdrop = backdrop,
                shape = { Capsule() },
                effects = {
                    vibrancy()
                    blur(6f.dp.toPx())
                    lens(10f.dp.toPx(), 18f.dp.toPx())
                },
                highlight = { Highlight.Default },
                onDrawSurface = { drawRect(Color(0xFF5252FF).copy(alpha = 0.88f)) }
            )
            .clickable { onClick() }
            .padding(horizontal = 14.dp, vertical = 9.dp)
    ) {
        BasicText(label, style = TextStyle(Color.White, 13.sp, FontWeight.Bold))
    }
}
